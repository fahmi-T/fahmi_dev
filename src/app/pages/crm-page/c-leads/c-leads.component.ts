import { Component, TemplateRef, ViewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NewLeadsComponent } from './new-leads/new-leads.component';
import { ActiveLeadsComponent } from './active-leads/active-leads.component';
import { RevenueGrowthComponent } from './revenue-growth/revenue-growth.component';
import { MatCardModule } from '@angular/material/card';
import { LeadConversionComponent } from './lead-conversion/lead-conversion.component';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { formatDate, NgClass, NgFor, NgIf } from '@angular/common';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { SelectionModel } from '@angular/cdk/collections';
import { MatButtonModule } from '@angular/material/button';
import { CustomizerSettingsService } from '../../../customizer-settings/customizer-settings.service';
import { MatTabsModule } from '@angular/material/tabs';
import { MatIconModule } from '@angular/material/icon';
import { CLeadKanbanComponent } from '../c-lead-kanban/c-lead-kanban.component';
import { LeadsService } from '../../../services/lead.service';
import { ToastrService } from 'ngx-toastr';
import { HttpParams } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import {
    INDIA_STATE_DISTRICT_MAP,
    INDIA_STATE_OPTIONS,
    INSTITUTE_TYPE_OPTIONS,
    LEAD_STATUS_FILTER_OPTIONS,
} from '../../../shared/crm-field-options';
import { UsersService } from '../../../services/users.service';

@Component({
    selector: 'app-c-leads',
    imports: [
        RouterLink,
        MatCardModule,
        NewLeadsComponent,
        ActiveLeadsComponent,
        LeadConversionComponent,
        RevenueGrowthComponent,
        MatTabsModule,
        MatIconModule,
        MatTooltipModule,
        MatCheckboxModule,
        NgIf,
        MatPaginatorModule,
        MatTableModule,
        MatButtonModule,
        CLeadKanbanComponent,
        FormsModule, // ✅ needed for [(ngModel)]
        MatFormFieldModule,
        MatInputModule,
        MatSelectModule,
        MatDatepickerModule,
        MatNativeDateModule,
        NgFor,
        NgClass,
    ],
    templateUrl: './c-leads.component.html',
    styleUrl: './c-leads.component.scss',
})
export class CLeadsComponent {
    ELEMENT_DATA: PeriodicElement[] = [];
    readonly statusOptions = LEAD_STATUS_FILTER_OPTIONS;
    private readonly leadStatusLabelMap = new Map<string, string>([
        ['NEW', 'New'],
        ['IN_PROGRESS', 'In Progress'],
        ['ON_HOLD', 'On Hold'],
        ['WON', 'Won'],
        ['LOST', 'Lost'],
        ['OTHER', 'Other'],
    ]);
    readonly instituteTypeOptions = INSTITUTE_TYPE_OPTIONS;
    readonly stateOptions = INDIA_STATE_OPTIONS;
    filteredStateOptions = INDIA_STATE_OPTIONS;
    districtOptions: { value: string; label: string }[] = [];
    filteredDistrictOptions: { value: string; label: string }[] = [];

    page: number = 1;
    pageSize: number = 20;
    totalRecords: number = 0;
    leads: any;
    searchField: string = ''; // Initialize the property
    searchLocationField: string = '';
    selectedStatus: string = '';
    selectedAssignTo: string = '';
    selectedInstituteType: string = '';
    selectedState: string = '';
    selectedDistrict: string = '';
    stateSearchTerm = '';
    districtSearchTerm = '';
    fromDateFilter: Date | null = null;
    toDateFilter: Date | null = null;
    users: any;
    user_type: any;

    displayedColumns: string[] = [
        // 'select',
        // 'contact_id',
        'sr',
        'customer_name',
        'email',
        'phone',
        'location',
        'assign_to',
        'created_date',
        'status',
        'lead_source',
        'action',
    ];
    dataSource = new MatTableDataSource<PeriodicElement>(this.ELEMENT_DATA);
    selection = new SelectionModel<PeriodicElement>(true, []);

    @ViewChild(MatPaginator) paginator!: MatPaginator;

       @ViewChild('confirmDialog') confirmDialog!: TemplateRef<any>;
    dialogRef!: MatDialogRef<any>;
    selectedId: any;

    constructor(
        public themeService: CustomizerSettingsService,
        private leadsService: LeadsService,
        private toastr: ToastrService,
                private dialog: MatDialog,
        private usersService: UsersService

    ) {}

    ngOnInit(): void {
        this.user_type =
            typeof localStorage !== 'undefined'
                ? localStorage.getItem('user_type')
                : null;
        this.getLeadsList();
        this.getUserList();
    }

    ngAfterViewInit() {
        // listen to paginator changes
        console.log('**********page changed**********');
        this.paginator.page.subscribe((event) => {
            this.page = event.pageIndex + 1; // MatPaginator is 0-based, API is 1-based
            this.pageSize = event.pageSize;
            this.getLeadsList();
        });
    }

    applyFilter() {
        this.resetToFirstPage();
        this.getLeadsList();
    }

    filterStatus(event: any) {
        this.selectedStatus = event.value ?? '';
        this.resetToFirstPage();
        this.getLeadsList();
    }

    filterAssignTo(event: any) {
        this.selectedAssignTo = event.value ?? '';
        this.resetToFirstPage();
        this.getLeadsList();
    }

    applyLocationFilter() {
        this.resetToFirstPage();
        this.getLeadsList();
    }

    clearSearchLocation() {
        this.searchLocationField = '';
        this.resetToFirstPage();
        this.getLeadsList();
    }

    filterInstituteType(event: any) {
        this.selectedInstituteType = event.value ?? '';
        this.resetToFirstPage();
        this.getLeadsList();
    }

    filterState(event: any) {
        this.selectedState = event.value ?? '';
        this.selectedDistrict = '';
        this.updateDistrictOptions(this.selectedState);
        this.resetToFirstPage();
        this.getLeadsList();
    }

    filterDistrict(event: any) {
        this.selectedDistrict = event.value ?? '';
        this.resetToFirstPage();
        this.getLeadsList();
    }

    onStateDropdownOpened(opened: boolean): void {
        if (opened) {
            this.filterStateOptions('');
        }
    }

    onDistrictDropdownOpened(opened: boolean): void {
        if (opened) {
            this.filterDistrictOptions('');
        }
    }

    filterStateOptions(searchTerm: string): void {
        this.stateSearchTerm = searchTerm;
        this.filteredStateOptions = this.filterOptions(this.stateOptions, searchTerm);
    }

    filterDistrictOptions(searchTerm: string): void {
        this.districtSearchTerm = searchTerm;
        this.filteredDistrictOptions = this.filterOptions(
            this.districtOptions,
            searchTerm,
        );
    }

    filterDateRange() {
        this.resetToFirstPage();
        this.getLeadsList();
    }

    clearFromDate() {
        this.fromDateFilter = null;
        this.resetToFirstPage();
        this.getLeadsList();
    }

    clearToDate() {
        this.toDateFilter = null;
        this.resetToFirstPage();
        this.getLeadsList();
    }

    clearAllFilters() {
        this.searchField = '';
        this.searchLocationField = '';
        this.selectedStatus = '';
        this.selectedAssignTo = '';
        this.selectedInstituteType = '';
        this.selectedState = '';
        this.selectedDistrict = '';
        this.updateDistrictOptions('');
        this.fromDateFilter = null;
        this.toDateFilter = null;
        this.resetToFirstPage();
        this.getLeadsList();
    }

    /** Whether the number of selected elements matches the total number of rows. */
    isAllSelected() {
        const numSelected = this.selection.selected.length;
        const numRows = this.dataSource.data.length;
        return numSelected === numRows;
    }

    /** Selects all rows if they are not all selected; otherwise clear selection. */
    toggleAllRows() {
        if (this.isAllSelected()) {
            this.selection.clear();
            return;
        }
        this.selection.select(...this.dataSource.data);
    }

    /** The label for the checkbox on the passed row */
    checkboxLabel(row?: PeriodicElement): string {
        if (!row) {
            return `${this.isAllSelected() ? 'deselect' : 'select'} all`;
        }
        return `${this.selection.isSelected(row) ? 'deselect' : 'select'} row ${
            row.customer_name + 1
        }`;
    }

    clearSearch() {
        this.searchField = ''; // Clear the input by setting the property to an empty string
        this.resetToFirstPage();
        this.getLeadsList();
    }

    getSerialNumber(index: number): number {
        return (this.page - 1) * this.pageSize + index + 1;
    }

    private getLeadsList(params?: any): void {
        const requestParams = this.buildLeadParams(params);
        this.leadsService.getLead(this.page, requestParams).subscribe({
            next: (response) => {
                if (response && response.success) {
                    this.totalRecords = response.data?.total;

                    const leads = response.data?.leads || [];

                    this.ELEMENT_DATA = leads.map((u: any) => {
                        const interestedVariants =
                            this.getInterestedVariants(u);

                        return {
                            id: u.id,
                            // contact_id: u.unique_id || 'N/A',

                            customer_name: u.customer_name || 'N/A',
                            email: u.email || 'N/A',
                            location: u.user_location || 'N/A',
                            phone: u.phone
                                ? u.code === 'OTHER'
                                    ? u.phone
                                    : `${u.code} ${u.phone}`
                                : '-',
                            lead_source: u.lead_source || 'N/A',

                            courses: interestedVariants,
                            courses_display: interestedVariants,
                            created_date: u.created_date || 'N/A',

                            assign_to: Array.isArray(u?.assign_to)
                                ? u.assign_to
                                      .map(
                                          (owner: any) =>
                                              owner?.name ||
                                              owner?.user_name ||
                                              owner,
                                      )
                                      .filter(Boolean)
                                      .join(', ')
                                : u?.assign_to?.name ||
                                  u?.assign_to?.user_name ||
                                  u?.assign_to ||
                                  'N/A',

                            status: this.normalizeLeadStatus(u.status),
                            action: '', // we will handle icons directly in template
                        };
                    });

                    this.dataSource.data = this.ELEMENT_DATA;
                } else {
                    // this.toastr.error('Failed to load Contact', 'Failed');
                    console.error('Failed to load contact:', response?.message);
                }
            },
            error: (error) => {
                console.error('API error:', error);
            },
        });
    }

    private getInterestedVariants(lead: any): string {
        const itemVariants = Array.isArray(lead?.items)
            ? lead.items
                  .map(
                      (item: any) =>
                          item?.service?.service_name || item?.service_name,
                  )
                  .filter(Boolean)
            : [];

        if (itemVariants.length) {
            return itemVariants.join(', ');
        }

        const courseVariants = Array.isArray(lead?.courses)
            ? lead.courses
                  .map((course: any) => course?.service_name || course)
                  .filter(Boolean)
            : lead?.courses?.service_name || lead?.courses
              ? [lead?.courses?.service_name || lead?.courses]
              : [];

        return courseVariants.length ? courseVariants.join(', ') : 'N/A';
    }

    private buildLeadParams(baseParams?: HttpParams): HttpParams {
        let params = baseParams ?? new HttpParams();

        if (this.searchField?.trim()) {
            params = params.set('search', this.searchField.trim());
        }

        if (this.selectedStatus !== '') {
            params = params.set('status', this.selectedStatus);
        }

        if (this.selectedAssignTo !== '') {
            params = params.set('assign_to', this.selectedAssignTo);
        }

        if (this.searchLocationField?.trim()) {
            params = params.set('search_location', this.searchLocationField.trim());
        }

        if (this.selectedInstituteType !== '') {
            params = params.set('institute_type', this.selectedInstituteType);
        }

        if (this.selectedState !== '') {
            params = params.set('state', this.selectedState);
        }

        if (this.selectedDistrict !== '') {
            params = params.set('district', this.selectedDistrict);
        }

        if (this.fromDateFilter) {
            params = params.set('from_date', this.formatDateParam(this.fromDateFilter));
        }

        if (this.toDateFilter) {
            params = params.set('to_date', this.formatDateParam(this.toDateFilter));
        }

        return params;
    }

    private formatDateParam(date: Date): string {
        return formatDate(date, 'yyyy-MM-dd', 'en-US');
    }

    private getUserList(): void {
        this.usersService.getActiveUsers(this.page).subscribe({
            next: (response) => {
                if (response && response.success) {
                    this.users = response.data?.users || [];
                } else {
                    console.error('Failed to load users:', response?.message);
                }
            },
            error: (error) => {
                console.error('API error:', error);
            },
        });
    }

    private resetToFirstPage(): void {
        this.page = 1;
        if (this.paginator) {
            this.paginator.firstPage();
        }
    }

    private updateDistrictOptions(state: string): void {
        const districts = INDIA_STATE_DISTRICT_MAP[state] || [];
        this.districtOptions = districts.map((district) => ({
            value: district,
            label: district,
        }));
        this.districtSearchTerm = '';
        this.filteredDistrictOptions = this.districtOptions;
    }

    private filterOptions(
        options: { value: string; label: string }[],
        searchTerm: string,
    ): { value: string; label: string }[] {
        const normalizedSearchTerm = searchTerm.trim().toLowerCase();

        if (!normalizedSearchTerm) {
            return options;
        }

        return options.filter((option) =>
            option.label.toLowerCase().includes(normalizedSearchTerm),
        );
    }

    getLeadStatusLabel(status: any): string {
        const normalizedStatus = this.normalizeLeadStatus(status);

        return (
            this.leadStatusLabelMap.get(normalizedStatus) ||
            normalizedStatus.replace(/_/g, ' ') ||
            'N/A'
        );
    }

    getLeadStatusClass(status: any): string {
        switch (this.normalizeLeadStatus(status)) {
            case 'NEW':
                return 'new';
            case 'IN_PROGRESS':
                return 'in-progress';
            case 'ON_HOLD':
                return 'in-progress';
            case 'WON':
                return 'won';
            case 'LOST':
                return 'lost';
            default:
                return 'other';
        }
    }

    private normalizeLeadStatus(status: any): string {
        if (typeof status !== 'string') {
            return status ? String(status).trim().toUpperCase() : 'OTHER';
        }

        const normalizedStatus = status.trim().toUpperCase().replace(/[\s-]+/g, '_');

        if (normalizedStatus === 'INPROGRESS') {
            return 'IN_PROGRESS';
        }

        if (normalizedStatus === 'ONHOLD') {
            return 'ON_HOLD';
        }

        return normalizedStatus || 'OTHER';
    }

    
    openConfirmDialog(id: any) {
        this.selectedId = id;
        this.dialogRef = this.dialog.open(this.confirmDialog);
    }

    deleteContact() {
        this.leadsService.deleteContact(this.selectedId).subscribe({
            next: (response) => {
                if (response && response.success) {
                    this.selectedId = null;
                    this.dialogRef.close();
                    this.getLeadsList();

                    if (this.dialogRef) {
                        this.dialogRef.close();
                    }
                    this.toastr.success(
                       response.message || 'Deleted successfully',
                        'Success'
                    );
                } else {
                    this.toastr.error(
                        response?.message || 'Failed to delete lead',
                        'Error'
                    );
                }
            },
            error: (error) => {
                console.error('Error Delete leads:', error);
                this.toastr.error(
                    error?.error?.message || 'Error Delete leads',
                    'Error'
                );
            },
        });
    }
}

export interface PeriodicElement {
    // contact_id: string;
    id: any;
    customer_name: any;
    email: string;
    location: string;
    phone: string;
    assign_to: any;
    created_date: string;
    courses: any;
    courses_display: string;
    status: any;
    lead_source: any;
    action: any;
}
