import { Button, Field } from '../../components/ui'
import { t } from '../../i18n'
import { suggestPassword } from '../../lib/platform'

/** A password somebody on the team hands over, so it is readable and can be suggested. */
export function PasswordField({ label, hint, errors, value, onChange }: { label: string; hint: string; errors?: string[]; value: string; onChange: (value: string) => void }) {
  return (
    <Field label={label} hint={hint} errors={errors}>
      {(props) => (
        <div className="flex gap-2">
          <input {...props} type="text" autoComplete="off" spellCheck={false} maxLength={72} value={value} onChange={(event) => onChange(event.target.value)} className={`${props.className} min-w-0 flex-1 font-mono`} />
          <Button variant="secondary" className="h-auto!" onClick={() => onChange(suggestPassword())}>
            {t('admin.add.suggest')}
          </Button>
        </div>
      )}
    </Field>
  )
}
