import { Component } from '@angular/core';
import {
    FormBuilder,
    FormGroup,
    FormsModule,
    ReactiveFormsModule,
    Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatNativeDateModule } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CommonModule, NgIf } from '@angular/common';
import { CustomizerSettingsService } from '../../../customizer-settings/customizer-settings.service';
import { ToastrService } from 'ngx-toastr';
import { CampaignService } from '../../../services/campaign.service';

@Component({
    selector: 'app-c-create-campaign',
    imports: [
        MatCardModule,
        MatButtonModule,
        RouterLink,
        FormsModule,
        MatFormFieldModule,
        MatInputModule,
        MatDatepickerModule,
        MatNativeDateModule,
        ReactiveFormsModule,
        NgIf,
        CommonModule,
    ],
    templateUrl: './c-create-campaign.component.html',
    styleUrl: './c-create-campaign.component.scss',
})
export class CCreateCampaignComponent {
    campaignForm!: FormGroup;
    isSubmitting = false;
    campaignId: string | null = null;
    editMode: boolean = false;

    constructor(
        public themeService: CustomizerSettingsService,
        private fb: FormBuilder,
        private route: ActivatedRoute,
        private router: Router,
        private toastr: ToastrService,
        private campaignService: CampaignService,
    ) {}

    ngOnInit(): void {
        this.initializeCampaignForm();
        this.route.queryParams.subscribe((params) => {
            this.campaignId = params['campaign_id'] || null;
            if (this.campaignId) {
                this.editMode = true;
                this.loadCampaignDetails(this.campaignId);
            }
        });
    }

    initializeCampaignForm(): void {
        this.campaignForm = this.fb.group({
            campaign_name: ['', Validators.required],
            start_date: ['', Validators.required],
            end_date: ['', Validators.required],
            social_media_spend: [''],
            google_ads_spend: [''],
            direct_marketing_spend: [''],
            other_expense_spend: [''],
            total_spent: [''],
        });
    }

    createCampaign(): void {
        if (this.campaignForm.invalid) {
            this.campaignForm.markAllAsTouched();
            return;
        }

        this.isSubmitting = true;

        const formData = new FormData();
        Object.keys(this.campaignForm.controls).forEach((key) => {
            formData.append(key, this.campaignForm.get(key)?.value);
        });

        if (this.editMode && this.campaignId) {
            this.campaignService.updateCampaign(formData, this.campaignId).subscribe({
                next: (response) => {
                    if (response?.success) {
                        this.isSubmitting = false;
                        this.toastr.success(
                            response?.message ||
                                'Campaign Updated successfully',
                            'Success'
                        );
                    } else {
                        this.isSubmitting = false;
                        this.toastr.error(
                            response?.message || 'Failed to Update Campaign.',
                            'Error'
                        );
                    }
                },
                error: (error) => {
                    this.isSubmitting = false;
                    this.toastr.error(
                        error?.error?.message || 'Something went wrong.',
                        'Error'
                    );
                    console.error('API error:', error);
                },
            });
        } else {
            this.campaignService.createCampaign(formData).subscribe({
                next: (response) => {
                    if (response?.success) {
                        this.isSubmitting = false;
                        this.campaignForm.reset();
                        this.toastr.success(
                            response?.message ||
                                'Campaign Added successfully',
                            'Success'
                        );
                    } else {
                        this.isSubmitting = false;
                        this.toastr.error(
                            response?.message || 'Failed to Add Campaign.',
                            'Error'
                        );
                    }
                },
                error: (error) => {
                    this.isSubmitting = false;
                    this.toastr.error(
                        error?.error?.message || 'Something went wrong.',
                        'Error'
                    );
                    console.error('API error:', error);
                },
            });
        }
    }

    onCancel(): void {
        this.router.navigate(['/crm-page/campaigns']);
    }

    private loadCampaignDetails(campaignId: string): void {
        this.campaignService.getCampaignById(Number(campaignId)).subscribe({
            next: (response) => {
                if (response?.success && response?.campaign) {
                    const campaign = response.campaign;
                    this.campaignForm.patchValue({
                        campaign_name: campaign.campaign_name || '',
                        start_date: campaign.start_date
                            ? new Date(campaign.start_date)
                            : '',
                        end_date: campaign.end_date
                            ? new Date(campaign.end_date)
                            : '',
                        social_media_spend: campaign.social_media_spend ?? '',
                        google_ads_spend: campaign.google_ads_spend ?? '',
                        direct_marketing_spend:
                            campaign.direct_marketing_spend ?? '',
                        other_expense_spend: campaign.other_expense_spend ?? '',
                        total_spent: campaign.total_spent ?? '',
                    });
                } else {
                    this.toastr.error(
                        response?.message || 'Campaign not found.',
                        'Error'
                    );
                }
            },
            error: (error) => {
                console.error('Error loading campaign:', error);
                this.toastr.error(
                    error?.error?.message || 'Failed to load campaign.',
                    'Error'
                );
            },
        });
    }
}
