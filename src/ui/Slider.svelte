<script lang="ts">
  import { stepWithWheel } from './stepWithWheel';

  /** A slider with its label and its value written beside it; the mouse wheel moves it too. */
  let {
    label,
    min,
    max,
    step,
    value,
    valueText,
    accentColour,
    onChange,
  }: {
    label: string;
    min: number;
    max: number;
    step: number;
    value: number;
    /** The value as written beside the slider. */
    valueText: string;
    /** The colour of the slider, when not the one of the page. */
    accentColour?: string;
    onChange: (value: number) => void;
  } = $props();
</script>

<label>
  {label}
  <input
    type="range"
    {min}
    {max}
    {step}
    {value}
    {@attach stepWithWheel}
    style:accent-color={accentColour}
    oninput={(event) => onChange(Number(event.currentTarget.value))}
  />
  <output>{valueText}</output>
</label>

<style>
  label {
    display: flex;
    align-items: center;
    gap: 0.4rem;
  }

  /* Room for the widest value, so that the toolbar keeps its layout while the slider moves. */
  output {
    min-width: 3.5rem;
    font-variant-numeric: tabular-nums;
  }
</style>
