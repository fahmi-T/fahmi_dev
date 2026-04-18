import { Component, forwardRef, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

@Component({
    selector: 'app-lead-source-select',
    standalone: true,
    imports: [CommonModule, MatFormFieldModule, MatSelectModule],
    templateUrl: './lead-source-select.component.html',
    styleUrls: ['./lead-source-select.component.scss'],
    providers: [
        {
            provide: NG_VALUE_ACCESSOR,
            useExisting: forwardRef(() => LeadSourceSelectComponent),
            multi: true,
        },
    ],
})
export class LeadSourceSelectComponent implements ControlValueAccessor {
    @Input() label = 'Lead Source';
    @Input() placeholder = 'Select lead source';
    @Input() defaultValue = 'social_media';

    value: string = this.defaultValue;
    disabled = false;

    leadSources = [
        { value: 'social_media', label: 'Social Media' },
        { value: 'old_student', label: 'Old Customer' },
        { value: 'website', label: 'Website' },
        { value: 'referrel', label: 'Referral' },
        { value: 'cold_call', label: 'Cold Call' },
        { value: 'email_campaign', label: 'Email Campaign' },
        { value: 'online_store', label: 'Online Store' },
    ];

    onChange: (value: string) => void = () => {};
    onTouched: () => void = () => {};

    writeValue(value: string | null): void {
        this.value = value || this.defaultValue;
    }

    registerOnChange(fn: (value: string) => void): void {
        this.onChange = fn;
        if (this.value) {
            queueMicrotask(() => this.onChange(this.value));
        }
    }

    registerOnTouched(fn: () => void): void {
        this.onTouched = fn;
    }

    setDisabledState(isDisabled: boolean): void {
        this.disabled = isDisabled;
    }

    handleSelection(value: string): void {
        this.value = value;
        this.onChange(value);
        this.onTouched();
    }
}
