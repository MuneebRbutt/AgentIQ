"""Getting a deployment ready (FR-10-08; ADR-0012).

The container runs `python -m app.cli prepare` before the API starts (backend/docker/start.sh):

- the knowledge search index is rebuilt from the documents' stored text when it is missing,
  as it is after every deploy on a host without a persistent disk;
- with `DEMO_OPERATOR_EMAIL` and `DEMO_OPERATOR_PASSWORD` set, the three example businesses
  (hotel, restaurant, clinic) are created once, each an account with its own login, so a fresh
  deployment can be logged into straight away (M12: three live demos; ADR-0019);
- with `DEMO_ADMIN_EMAIL` and `DEMO_ADMIN_PASSWORD` set, a platform administrator is created
  once, for the admin console (ADR-0015).

`prefetch_models` downloads the embedding and sentiment models while the image is built, so
a cold start never waits for a download.
"""

import uuid
from dataclasses import dataclass

from sqlalchemy import select

from app.admin.auth import AdminAuthService
from app.admin.models import PlatformAdmin
from app.auth.models import Operator
from app.auth.service import AuthService
from app.core.clock import SystemClock
from app.core.config import Settings
from app.core.logging import get_logger
from app.db.session import create_engine, create_session_factory
from app.knowledge.embeddings import create_embedder
from app.profiles.examples import load_example
from app.profiles.schema import Domain
from app.profiles.service import ProfileService
from app.providers.sentiment import download_model
from app.tenancy.models import Tenant

log = get_logger(__name__)

DEMO_OPERATOR_NAME = "Demo Owner"


def index_is_missing(settings: Settings) -> bool:
    """True when the knowledge index has no files yet (an in-memory index always needs it)."""
    directory = settings.chroma_directory
    return directory is None or not directory.is_dir() or not any(directory.iterdir())


def prefetch_models(settings: Settings) -> list[str]:
    """Downloads the configured models now; raises if one can't be fetched."""
    fetched: list[str] = []
    if settings.embedding_provider == "minilm":
        create_embedder(settings).embed(["warm up"])
        fetched.append("all-MiniLM-L6-v2")
    if settings.sentiment_provider == "model":
        directory = settings.sentiment_model_directory / settings.sentiment_model.replace("/", "--")
        download_model(
            settings.sentiment_model,
            settings.sentiment_model_file,
            directory,
            base_url=settings.sentiment_model_base_url,
        )
        fetched.append(settings.sentiment_model)
    return fetched


@dataclass(frozen=True)
class DemoBusiness:
    name: str
    email: str
    created: bool


def demo_email(email: str, domain: Domain) -> str:
    """demo@x.test → demo+hotel@x.test: a login for each example, all in one mailbox."""
    mailbox, _, host = email.strip().lower().partition("@")
    return f"{mailbox}+{domain.value}@{host}"


async def setup_demo(settings: Settings, email: str, password: str) -> list[DemoBusiness]:
    """Creates whichever example businesses are missing; running it again changes nothing.
    A login that exists keeps its password."""
    engine = create_engine(settings)
    clock = SystemClock()
    demo: list[DemoBusiness] = []
    try:
        async with create_session_factory(engine)() as db:
            for domain in Domain:
                config = load_example(domain)
                login = demo_email(email, domain)
                exists = await db.scalar(select(Operator.id).where(Operator.email == login))
                if exists is None:
                    tenant = Tenant(id=uuid.uuid4(), name=config.name)
                    db.add(tenant)
                    await db.flush()
                    await ProfileService(db, clock).add(tenant.id, config)
                    await AuthService(db, settings, clock).create_operator(
                        tenant=tenant, email=login, full_name=DEMO_OPERATOR_NAME, password=password
                    )
                demo.append(DemoBusiness(config.name, login, created=exists is None))
    finally:
        await engine.dispose()
    log.info("demo_ready", created=sum(business.created for business in demo))
    return demo


async def ensure_admin(settings: Settings, email: str, password: str) -> bool:
    """Create the platform administrator if missing. True if it was created; an existing
    administrator keeps their password."""
    engine = create_engine(settings)
    try:
        async with create_session_factory(engine)() as db:
            existing = await db.scalar(
                select(PlatformAdmin.id).where(PlatformAdmin.email == email.strip().lower())
            )
            if existing is not None:
                return False
            await AdminAuthService(db, settings, SystemClock()).create_admin(
                email=email, full_name="AgentIQ Administrator", password=password
            )
            log.info("demo_admin_created")
            return True
    finally:
        await engine.dispose()
