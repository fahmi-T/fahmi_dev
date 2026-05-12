import {
    AbstractControl,
    ValidationErrors,
    ValidatorFn,
    Validators,
} from '@angular/forms';

export const CRM_PHONE_PATTERN = /^\d{7,15}$/;
export const CRM_PINCODE_PATTERN = /^\d{6}$/;

export function trimmedRequiredValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
        const value = control.value;

        if (value === null || value === undefined || value === '') {
            return { required: true };
        }

        if (typeof value === 'string' && value.trim().length === 0) {
            return { required: true };
        }

        return null;
    };
}

export function optionalEmailValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
        const value = control.value;

        if (value === null || value === undefined || value === '') {
            return null;
        }

        return Validators.email(control);
    };
}
