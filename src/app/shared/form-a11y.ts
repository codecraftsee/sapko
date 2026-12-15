import { Directive, computed, inject } from '@angular/core';
import { FormField, FormRoot } from '@angular/forms/signals';

/**
 * Marks a Signal Forms control as invalid once the user has touched it: the `is-invalid` style
 * and `aria-invalid`, so screen readers announce the error state too.
 */
@Directive({
  selector: '[formField]',
  host: {
    '[class.is-invalid]': 'showError()',
    '[attr.aria-invalid]': 'showError() || null',
  },
})
export class InvalidFieldDirective {
  private readonly formField = inject(FormField);
  protected readonly showError = computed(() => {
    const state = this.formField.state();
    return state.touched() && state.invalid();
  });
}

/** When a submit is blocked by validation, moves focus to the first field with an error. */
@Directive({
  selector: 'form[formRoot]',
  host: { '(submit)': 'focusFirstInvalid()' },
})
export class FocusFirstInvalidDirective {
  private readonly formRoot = inject(FormRoot);

  protected focusFirstInvalid(): void {
    const tree = this.formRoot.fieldTree();
    if (tree().invalid()) tree().errorSummary()[0]?.fieldTree().focusBoundControl();
  }
}

/** Import alongside `FormRoot` and `FormField` in every Signal Forms component. */
export const FORM_A11Y = [InvalidFieldDirective, FocusFirstInvalidDirective] as const;
