import { Component, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatTabsModule } from '@angular/material/tabs';
import { RouterLink } from '@angular/router';
import { CustomizerSettingsService } from '../../customizer-settings/customizer-settings.service';
import { ContactService } from '../../services/contact.service';
import { NgFor, NgIf } from '@angular/common';

@Component({
    selector: 'app-chat',
    imports: [RouterLink, MatCardModule, MatMenuModule, MatButtonModule, MatFormFieldModule, MatInputModule, MatTabsModule, NgFor, NgIf],
    templateUrl: './chat.component.html',
    styleUrl: './chat.component.scss'
})
export class ChatComponent implements OnInit {
    contacts: any[] = [];

    constructor(
        public themeService: CustomizerSettingsService,
        private contactService: ContactService
    ) {}

    ngOnInit(): void {
        this.getContacts();
    }

    getContacts(): void {
        this.contactService.getContact(1).subscribe({
            next: (response) => {
                if (response && response.success) {
                    this.contacts = response.data?.contacts || [];
                }
            },
            error: (error) => {
                console.error('Error fetching contacts:', error);
            }
        });
    }
}