import { Component, OnInit } from '@angular/core';
import { CommonModule, formatDate } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatButtonModule } from '@angular/material/button';
import { CampaignService } from '../../services/campaign.service';
import { HttpParams } from '@angular/common/http';
import { LeadSourceSelectComponent } from '../../shared/lead-source-select/lead-source-select.component';
import { IncentiveService } from '../../services/incentive.service';
import { UsersService } from '../../services/users.service';

@Component({
    selector: 'app-reports',
    standalone: true,
    imports: [
        CommonModule,
        MatCardModule,
        RouterLink,
        FormsModule,
        MatFormFieldModule,
        MatInputModule,
        MatSelectModule,
        MatDatepickerModule,
        MatNativeDateModule,
        MatButtonModule,
        LeadSourceSelectComponent,
    ],
    templateUrl: './reports.component.html',
    styleUrls: ['./reports.component.scss'],
})
export class ReportsComponent implements OnInit {
    filters = {
        from_date: null as Date | null,
        to_date: null as Date | null,
        campaign: '',
        lead_source: '',
        sales_person: '',
    };

    campaigns: any[] = [];
    campaignSearch = '';
    campaignPage = 1;
    salesPeople = ['Reyaz', 'Aditi', 'Nikhil', 'Farah'];

    fromDate = '2026-03-01';
    toDate = '2026-03-31';
    salesPerson = 'Reyaz';

    summaryRows = [
        { metric: 'Total Leads', amount: 128 },
        { metric: 'Total Lead Value', amount: ' 3,45,000' },
        { metric: 'Total Business Value', amount: ' 1,95,000' },
        { metric: 'Total Expense', amount: ' 1,25,500' },
    ];

    detailRows = [
        {
            date: '2026-03-16',
            leadName: 'Anaz Mohammed',
            customer: 'DFBD Pvt Ltd',
            salesPerson: 'Reyaz',
            leadValue: ' 45,000',
            businessValue: ' 30,000',
            collectionAmount: ' 25,000',
            status: 'OPEN',
        },
        {
            date: '2026-03-14',
            leadName: 'Riya Sharma',
            customer: 'Nova Schools',
            salesPerson: 'Reyaz',
            leadValue: ' 60,000',
            businessValue: ' 40,000',
            collectionAmount: ' 35,000',
            status: 'IN_PROGRESS',
        },
        {
            date: '2026-03-12',
            leadName: 'Rahul Verma',
            customer: 'Bright Kids',
            salesPerson: 'Reyaz',
            leadValue: ' 25,000',
            businessValue: ' 18,000',
            collectionAmount: ' 12,500',
            status: 'CLOSED',
        },
    ];

    incentiveRows: any[] = [];
    incentiveSearch = '';
    incentiveUserId = '';
    incentiveFromDate: Date | null = null;
    incentiveToDate: Date | null = null;
    users: any[] = [];

    constructor(
        private campaignService: CampaignService,
        private incentiveService: IncentiveService,
        private usersService: UsersService,
    ) {}

    ngOnInit(): void {
        this.getCampaigns();
        this.getUsers();
        this.getIncentives();
    }

    getCampaigns(search?: string): void {
        let params = new HttpParams();
        if (search) {
            params = params.set('search', search);
        }

        this.campaignService.getCampaignList(this.campaignPage, params).subscribe({
            next: (response) => {
                if (response && response.success) {
                    this.campaigns = response.data?.campaigns || [];
                } else {
                    this.campaigns = [];
                }
            },
            error: () => {
                this.campaigns = [];
            },
        });
    }

    searchCampaigns(): void {
        this.getCampaigns(this.campaignSearch);
    }

    getIncentives(): void {
        const params = this.incentiveService.buildListParams({
            search: this.incentiveSearch,
            user_id: this.incentiveUserId,
            from_date: this.incentiveFromDate
                ? this.formatDateParam(this.incentiveFromDate)
                : '',
            to_date: this.incentiveToDate
                ? this.formatDateParam(this.incentiveToDate)
                : '',
        });

        this.incentiveService.getIncentiveList(1, params).subscribe({
            next: (response) => {
                if (response?.success) {
                    const incentives = response.data?.incentives || [];
                    this.incentiveRows = incentives.flatMap((incentive: any) => {
                        const items = Array.isArray(incentive?.items)
                            ? incentive.items
                            : [];

                        return items.map((item: any) => ({
                            incentive_id: incentive.id,
                            total_amount: incentive.total_amount,
                            created_at: incentive.createdAt,
                            customer_name:
                                incentive?.customer?.firstName ||
                                incentive?.customer?.customer_name ||
                                incentive?.customer?.name ||
                                'N/A',
                            user_name:
                                item?.user?.name ||
                                item?.user?.user_name ||
                                'N/A',
                            percentage: item?.percentage || 0,
                            incentive_amount: item?.incentive_amount || 0,
                        }));
                    });
                } else {
                    this.incentiveRows = [];
                }
            },
            error: () => {
                this.incentiveRows = [];
            },
        });
    }

    getUsers(): void {
        this.usersService.getActiveUsers(1).subscribe({
            next: (response) => {
                if (response?.success) {
                    this.users = response.data?.users || [];
                } else {
                    this.users = [];
                }
            },
            error: () => {
                this.users = [];
            },
        });
    }

    onIncentiveSearch(): void {
        this.getIncentives();
    }

    onIncentiveUserChange(): void {
        this.getIncentives();
    }

    onIncentiveDateChange(): void {
        this.getIncentives();
    }

    clearIncentiveFromDate(): void {
        this.incentiveFromDate = null;
        this.getIncentives();
    }

    clearIncentiveToDate(): void {
        this.incentiveToDate = null;
        this.getIncentives();
    }

    clearIncentiveFilters(): void {
        this.incentiveSearch = '';
        this.incentiveUserId = '';
        this.incentiveFromDate = null;
        this.incentiveToDate = null;
        this.getIncentives();
    }

    private formatDateParam(date: Date): string {
        return formatDate(date, 'yyyy-MM-dd', 'en-US');
    }
}
