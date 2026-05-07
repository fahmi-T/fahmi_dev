import { formatDate, NgFor, NgIf } from '@angular/common';
import { Component, ViewChild, OnInit, TemplateRef } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterLink } from '@angular/router';
import { TicketsOpenComponent } from '../../../dashboard/help-desk/tickets-open/tickets-open.component';
import { TicketsInProgressComponent } from '../../../dashboard/help-desk/tickets-in-progress/tickets-in-progress.component';
import { TicketsResolvedComponent } from '../../../dashboard/help-desk/tickets-resolved/tickets-resolved.component';
import { TicketsClosedComponent } from '../../../dashboard/help-desk/tickets-closed/tickets-closed.component';
import { CustomizerSettingsService } from '../../../customizer-settings/customizer-settings.service';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { TaskService } from '../../../services/task.service';
import { HttpParams } from '@angular/common/http';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import {
    TASK_PRIORITY_FILTER_OPTIONS,
    TASK_STATUS_FILTER_OPTIONS,
} from '../../../shared/crm-field-options';
import { ToastrService } from 'ngx-toastr';
import { MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';

@Component({
    selector: 'app-hd-tickets',
    imports: [
        RouterLink,
        TicketsOpenComponent,
        MatDatepickerModule,
        MatNativeDateModule,
        MatFormFieldModule,
        MatInputModule,
        MatSelectModule,
        TicketsInProgressComponent,
        TicketsResolvedComponent,
        TicketsClosedComponent,
        MatCardModule,
        MatMenuModule,
        MatButtonModule,
        MatTableModule,
        MatPaginatorModule,
        NgFor,
        NgIf,
        MatTooltipModule,
        MatProgressBarModule,
            FormsModule,
        ReactiveFormsModule,
                MatIconModule,
        MatDialogModule,

    ],
    
    templateUrl: './hd-tickets.component.html',
    styleUrls: ['./hd-tickets.component.scss'],
})
export class HdTicketsComponent implements OnInit {
    displayedColumns: string[] = [
        'ticketID',
        'title',
        // 'school',
                 'lead',

        'priority',
        'createdDate',
        'dueDate',
        'status',
        'action',
    ];
    dataSource = new MatTableDataSource<TaskElement>();
    isLoading = false;

    @ViewChild(MatPaginator) paginator!: MatPaginator;

    @ViewChild('confirmDialog') confirmDialog!: TemplateRef<any>;
    dialogRef!: MatDialogRef<any>;
    selectedId: any;

    createdDateFilter: Date | null = null;
    dueDateFilter: Date | null = null;
        logDateFilter: Date | null = null;

    priorityFilter: string = '';
    statusFilter: string = '';
        page: number = 1;
    pageSize: number = 20;
    totalRecords: number = 0;
        searchField: string = ''; // Initialize the property
    filterCreatedDateValue: any;
    filterDueDateValue: any;
        filterlogDateValue: any;

    filterStatusValue: any;
    filterPriorityValue: any;
    taskStatusFilterOptions = TASK_STATUS_FILTER_OPTIONS;
    taskPriorityFilterOptions = TASK_PRIORITY_FILTER_OPTIONS;
    user_type: string | null = null;


    constructor(
        public themeService: CustomizerSettingsService,
        private taskService: TaskService,
        private router: Router,
        private toastr: ToastrService,
        private dialog: MatDialog
    ) {}

    ngOnInit(): void {
        this.user_type =
            typeof localStorage !== 'undefined'
                ? localStorage.getItem('user_type')
                : null;
        this.loadTasks();
    }

      ngAfterViewInit() {
        // listen to paginator changes
        console.log('**********page changed**********');
        this.paginator.page.subscribe((event) => {
            this.page = event.pageIndex + 1; // MatPaginator is 0-based, API is 1-based
            this.pageSize = event.pageSize;
            this.loadTasks();
        });
    }

    loadTasks(): void {
            let params = new HttpParams();
        if (this.searchField) params = params.set('search', this.searchField);

        if (this.filterCreatedDateValue)
            params = params.set('createdDate', this.filterCreatedDateValue);

        if (this.filterDueDateValue)
            params = params.set('dueDate', this.filterDueDateValue);

            if (this.filterlogDateValue)
            params = params.set('logDate', this.filterlogDateValue);

               if (this.filterStatusValue)
            params = params.set('status', this.filterStatusValue);

                         if (this.filterPriorityValue)
            params = params.set('priority', this.filterPriorityValue);
     
        this.isLoading = true;
        this.taskService.getTasks(this.page,params).subscribe({
            next: (response: any) => {
                                                        this.totalRecords = response.data?.total;

                // Map API response to TaskElement format
                const tasks =
                    response.data?.tasks?.map((task: any) =>
                        this.mapApiTaskToElement(task)
                    ) || [];
                this.dataSource.data = tasks;
                this.dataSource.filterPredicate = this.customFilterPredicate();
                this.isLoading = false;
            },
            error: (error) => {
                console.error('Error loading tasks:', error);
                console.error('Error details:', error.error);
                console.error('Error status:', error.status);
                console.error('Error URL:', error.url);
                this.isLoading = false;
                // Fallback to mock data for now
                // this.dataSource.data = ELEMENT_DATA;
                this.dataSource.filterPredicate = this.customFilterPredicate();
            },
        });
    }

    private mapApiTaskToElement(task: any): TaskElement {
        // Use placeholder image service for missing images
    
        return {
            id: task.id,
            ticketID: `#${task.id || 'N/A'}`,
            title: task.task_title || 'No Title',
            // type: task.task_type,
      createdDate: task.createdAt
  ? new Date(task.createdAt).toLocaleDateString("en-GB")
  : "N/A",

            dueDate: task.due_date
                ? new Date(task.due_date).toLocaleDateString("en-GB")
                : 'N/A',
                lead: task?.lead || null,
            priority: task.priority || 'N/A',
            // school:task?.school?.school_name || 'N/A',

            status: task.status,
            action: {
                view: 'visibility',
                delete: 'delete',
            },
        };
    }





    applyAllFilters() {
        this.dataSource.filter = '' + Math.random(); // Trigger table refresh
    }

    customFilterPredicate() {
        return (data: TaskElement, filter: string): boolean => {
            let matchesCreatedDate = true;
            let matchesDueDate = true;
            let matchesPriority = true;
            let matchesStatus = true;

            if (this.createdDateFilter) {
                matchesCreatedDate =
                    new Date(data.createdDate).toDateString() ===
                    this.createdDateFilter.toDateString();
            }

            if (this.dueDateFilter) {
                matchesDueDate =
                    new Date(data.dueDate).toDateString() ===
                    this.dueDateFilter.toDateString();
            }

            if (this.priorityFilter) {
                matchesPriority = data.priority === this.priorityFilter;
            }

            if (this.statusFilter) {
                // Check data.status object
                matchesStatus = Object.values(data.status).includes(
                    this.statusFilter
                );
            }

            return (
                matchesCreatedDate &&
                matchesDueDate &&
                matchesPriority &&
                matchesStatus
            );
        };
    }



    applyFilter() {
        // const filterValue = (event.target as HTMLInputElement).value;
        // this.dataSource.filter = filterValue.trim().toLowerCase();

        this.loadTasks();
    }

    viewTask(ticketId: string): void {
        // Extract numeric ID from ticketId (remove # prefix)
        const taskId = ticketId.replace('#', '');
        console.log('Viewing task:', taskId);
        // Navigate to task details page
        this.router.navigate(['/task/ticket-details', taskId]);
    }

    editTask(ticketId: string): void {
        // Extract numeric ID from ticketId (remove # prefix)
        const taskId = ticketId.replace('#', '');
        console.log('Editing task:', taskId);
        // Navigate to task edit page
        this.router.navigate(['/task/edit-ticket', taskId]);
    }

    deleteTask(taskId: any): void {
        if (this.user_type !== 'ADMIN') {
            return;
        }

        this.selectedId = taskId;
        this.dialogRef = this.dialog.open(this.confirmDialog);
    }

    deleteConfirmedTask(): void {
        this.taskService.deleteTask(this.selectedId).subscribe({
            next: (response) => {
                if (response && response.success) {
                    this.selectedId = null;
                    this.dialogRef.close();
                    this.loadTasks();
                    this.toastr.success(
                        response.message || 'Task deleted successfully',
                        'Success'
                    );
                } else {
                    this.toastr.error(
                        response?.message || 'Failed to delete task',
                        'Error'
                    );
                }
            },
            error: (error) => {
                console.error('Error deleting task:', error);
                this.toastr.error(
                    error?.error?.message || 'Error deleting task',
                    'Error'
                );
            },
        });
    }
    
    clearSearch() {
                this.searchField = ''; // Clear the input by setting the property to an empty string

        this.loadTasks();

    }
        filterCreatedDate(event: any) {
        if (event.value) {
            this.filterCreatedDateValue = formatDate(
                event.value,
                'yyyy-MM-dd',
                'en-US'
            );
            this.loadTasks();
        }
    }

    filterDueDate(event: any) {
        if (event.value) {
            this.filterDueDateValue = formatDate(
                event.value,
                'yyyy-MM-dd',
                'en-US'
            );
            this.loadTasks();
        }
    }

       filterlogDate(event: any) {
        if (event.value) {
            this.filterlogDateValue = formatDate(
                event.value,
                'yyyy-MM-dd',
                'en-US'
            );
            this.loadTasks();
        }
    }
    
    resetFilters() {
        this.createdDateFilter = null;
        this.dueDateFilter = null;
           this.logDateFilter = null;

        this.filterCreatedDateValue = null;
        this.filterDueDateValue = null;
                this.filterlogDateValue = null;


        this.loadTasks();
    }
        filterStatus(event: any) {
        this.filterStatusValue = event.value;
        this.loadTasks();
    }

      filterPriority(event: any) {
        this.filterPriorityValue = event.value;
        this.loadTasks();
    }
}

export interface TaskElement {
    id: any;
    ticketID: string;
    title: string;
    // school: any;
    priority: string;
    lead: any;

    createdDate: string;
    dueDate: string;
    status: any;
    action: any;
}
