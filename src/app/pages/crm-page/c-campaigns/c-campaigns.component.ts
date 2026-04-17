import { Component, TemplateRef, ViewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { FormsModule } from '@angular/forms';
import { NgIf } from '@angular/common';
import { MatTooltipModule } from '@angular/material/tooltip';
import { CustomizerSettingsService } from '../../../customizer-settings/customizer-settings.service';
import { CampaignService } from '../../../services/campaign.service';
import { HttpParams } from '@angular/common/http';

@Component({
    selector: 'app-c-campaigns',
    imports: [
        RouterLink,
        MatCardModule,
        MatPaginatorModule,
        MatTableModule,
        MatButtonModule,
        MatFormFieldModule,
        MatInputModule,
        MatIconModule,
        MatTooltipModule,
        FormsModule,
        NgIf,
    ],
    templateUrl: './c-campaigns.component.html',
    styleUrl: './c-campaigns.component.scss',
})
export class CCampaignsComponent {
    ELEMENT_DATA: CampaignRow[] = [];

    page: number = 1;
    pageSize: number = 20;
    totalRecords: number = 0;
    searchField: string = '';

    displayedColumns: string[] = [
        'sr',
        'campaign_name',
        'start_date',
        'end_date',
        'social_media_spend',
        'google_ads_spend',
        'direct_marketing_spend',
        'other_expense_spend',
        'total_spent',
        'action',
    ];

    dataSource = new MatTableDataSource<CampaignRow>(this.ELEMENT_DATA);

    @ViewChild(MatPaginator) paginator!: MatPaginator;

    constructor(
        public themeService: CustomizerSettingsService,
        private campaignService: CampaignService,
    ) {}

    ngOnInit(): void {
        this.getCampaignsList();
    }

    ngAfterViewInit() {
        this.paginator.page.subscribe((event) => {
            this.page = event.pageIndex + 1;
            this.pageSize = event.pageSize;
            this.getCampaignsList();
        });
    }

    applyFilter() {
        let params = new HttpParams().set('search', this.searchField);
        this.getCampaignsList(params);
    }

    clearSearch() {
        this.getCampaignsList();
        this.searchField = '';
    }

    private getCampaignsList(params?: any): void {
        this.campaignService.getCampaignList(this.page, params).subscribe({
            next: (response) => {
                if (response && response.data) {
                    this.totalRecords = response.data?.total || 0;

                    const campaigns = response.data?.campaigns || [];

                    this.ELEMENT_DATA = campaigns.map((c: any) => ({
                        id: c.id,
                        campaign_name: c.campaign_name || 'N/A',
                        start_date: c.start_date || 'N/A',
                        end_date: c.end_date || 'N/A',
                        social_media_spend: c.social_media_spend ?? '-',
                        google_ads_spend: c.google_ads_spend ?? '-',
                        direct_marketing_spend: c.direct_marketing_spend ?? '-',
                        other_expense_spend: c.other_expense_spend ?? '-',
                        total_spent: c.total_spent ?? '-',
                    }));

                    this.dataSource.data = this.ELEMENT_DATA;
                } else {
                    console.error('Failed to load campaigns:', response?.message);
                }
            },
            error: (error) => {
                console.error('API error:', error);
            },
        });
    }

    getSerialNumber(index: number): number {
        return (this.page - 1) * this.pageSize + index + 1;
    }
}

export interface CampaignRow {
    id: any;
    campaign_name: string;
    start_date: string;
    end_date: string;
    social_media_spend: any;
    google_ads_spend: any;
    direct_marketing_spend: any;
    other_expense_spend: any;
    total_spent: any;
    action:any
}
