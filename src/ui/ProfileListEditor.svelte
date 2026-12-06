<script lang="ts">
  import { MAX_PROFILE_ANGLE, withProfileChanged, withProfileRemoved, type Profile, type WallProfiles } from '../engine/profiles/profiles';
  import { translation } from '../i18n/translation.svelte';
  import ColourSwatch from './ColourSwatch.svelte';

  /**
   * The profiles of the wall, to add, rename, delete, and set the angle of. Each field is taken
   * when it is left, or when Enter is pressed: one action to undo, not one per key.
   */
  let {
    profiles,
    addedId,
    onChange,
    onAdd,
    onClose,
  }: {
    profiles: WallProfiles;
    /** The profile added last: its label is selected, to be typed over at once. */
    addedId: number | null;
    onChange: (next: WallProfiles) => void;
    onAdd: () => void;
    onClose: () => void;
  } = $props();

  /** A label left empty is not taken: the field shows the label it had again. */
  function changeLabel(profile: Profile, field: HTMLInputElement) {
    const label = field.value.trim();
    if (label === '') field.value = profile.label;
    else onChange(withProfileChanged(profiles, { ...profile, label }));
  }

  /** An angle out of the range a wall can lean, or not a number, is not taken. */
  function changeAngle(profile: Profile, field: HTMLInputElement) {
    const angle = field.valueAsNumber;
    if (Number.isFinite(angle) && Math.abs(angle) <= MAX_PROFILE_ANGLE) onChange(withProfileChanged(profiles, { ...profile, angle }));
    else field.value = String(profile.angle);
  }

  function selectLabel(field: HTMLInputElement) {
    field.select();
  }

  const texts = $derived(translation.texts.profiles.list);
</script>

<section class="profile-list" aria-labelledby="profile-list-title">
  <h3 id="profile-list-title">{texts.title}</h3>
  <table>
    <thead>
      <tr>
        <th></th>
        <th>{texts.label}</th>
        <th>{texts.angle}</th>
        <th></th>
      </tr>
    </thead>
    <tbody>
      {#each profiles.list as profile (profile.id)}
        <tr>
          <td><ColourSwatch angle={profile.angle} /></td>
          <td>
            <input
              aria-label={texts.label}
              value={profile.label}
              onchange={(event) => changeLabel(profile, event.currentTarget)}
              {@attach profile.id === addedId && selectLabel}
            />
          </td>
          <td class="angle">
            <input
              aria-label={texts.angle}
              type="number"
              min={-MAX_PROFILE_ANGLE}
              max={MAX_PROFILE_ANGLE}
              step="1"
              value={profile.angle}
              onchange={(event) => changeAngle(profile, event.currentTarget)}
            />°
          </td>
          <td>
            <button onclick={() => onChange(withProfileRemoved(profiles, profile.id))}>{texts.remove}</button>
          </td>
        </tr>
      {/each}
    </tbody>
  </table>
  <p class="hint">{texts.angleHint}</p>
  <div class="actions">
    <button onclick={onAdd}>{texts.add}</button>
    <button onclick={onClose}>{texts.close}</button>
  </div>
</section>

<style>
  /* Over the top right of the image, like the help over the step. */
  .profile-list {
    position: absolute;
    top: 0.5rem;
    right: 0.5rem;
    max-width: min(28rem, 90%);
    padding: 0.75rem 1rem;
    border-radius: 6px;
    background: white;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.4);
  }

  h3 {
    margin: 0 0 0.5rem;
    font-size: 1rem;
  }

  table {
    border-collapse: collapse;
  }

  th {
    font-weight: normal;
    color: #555;
    text-align: left;
  }

  td {
    padding: 0.15rem 0.3rem;
  }

  input {
    font: inherit;
  }

  .angle {
    white-space: nowrap;
  }

  .angle input {
    width: 4.5em;
  }

  .hint {
    margin: 0.5rem 0;
    color: #555;
    font-size: 0.9rem;
  }

  .actions {
    display: flex;
    justify-content: space-between;
  }
</style>
