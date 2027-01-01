/** Where the shopper is in a form of a few steps. A step already passed can be tapped to go back. */
export default function StepBar({
  steps,
  step,
  onBack,
}: {
  steps: readonly string[];
  step: number;
  onBack: (n: number) => void;
}) {
  return (
    <ol className="grid auto-cols-fr grid-flow-col gap-2" aria-label="Steps">
      {steps.map((label, i) => (
        <li key={label} aria-current={i === step ? 'step' : undefined}>
          <button
            type="button"
            disabled={i >= step}
            onClick={() => onBack(i)}
            className="block min-h-11 w-full text-left disabled:cursor-default"
          >
            <span className={`block h-2 rounded-full ${i <= step ? 'bg-forest' : 'bg-line'}`} />
            <span className={`mt-2 block text-note ${i === step ? 'font-semibold text-ink' : 'text-ink-muted'}`}>
              {i + 1}. {label}
            </span>
          </button>
        </li>
      ))}
    </ol>
  );
}
