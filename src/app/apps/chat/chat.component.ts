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

import { MatCheckboxModule } from '@angular/material/checkbox';

@Component({
    selector: 'app-chat',
    imports: [RouterLink, MatCardModule, MatMenuModule, MatButtonModule, MatFormFieldModule, MatInputModule, MatTabsModule, MatCheckboxModule, NgFor, NgIf],
    templateUrl: './chat.component.html',
    styleUrl: './chat.component.scss'
})
export class ChatComponent implements OnInit {
    contacts: any[] = [];
    selectedContacts: any[] = [];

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

    messages = [
        { id: 1, phone: '+1 234-567-8901', text: 'Typing...', time: 'Just Now', active: true, userImg: 'images/users/user1.jpg', badge: 0, status: 'online' },
        { id: 2, phone: '+1 987-654-3210', text: 'Hello Mateo...', time: 'Sun 9:10 PM', active: false, userImg: 'images/users/user2.jpg', badge: 2, status: 'online' },
        { id: 3, phone: '+44 7700 900077', text: 'Great ! 🔥', time: 'Mon 2:12 PM', active: false, userImg: 'images/users/user4.jpg', badge: 0, status: 'offline' },
        { id: 4, phone: '+61 412 345 678', text: 'That cool, go for it...😀', time: 'Tue 8:50 AM', active: false, userImg: 'images/users/user5.jpg', badge: 0, status: 'online' },
        { id: 5, phone: '+49 151 23456789', text: 'Hello!', time: 'Wed 9:20 AM', active: false, userImg: 'images/users/user6.jpg', badge: 0, status: 'offline' },
        { id: 6, phone: '+81 90 1234 5678', text: 'How are you Luca? Would...😐', time: 'Wed 11:50 PM', active: false, userImg: 'images/users/user7.jpg', badge: 0, status: 'online' },
        { id: 7, phone: '+33 6 12 34 56 78', text: 'Voice message', time: 'Thu 6:10 PM', active: false, userImg: 'images/users/user8.jpg', badge: 0, status: 'offline', isVoice: true },
        { id: 8, phone: '+34 612 345 678', text: 'Cool ! 🔥', time: 'Fri 3:09 PM', active: false, userImg: 'images/users/user9.jpg', badge: 0, status: 'online' },
        { id: 9, phone: '+39 312 345 6789', text: 'What are you doing...🙁', time: 'Sun 9:51 PM', active: false, userImg: 'images/users/user10.jpg', badge: 0, status: 'offline' },
        { id: 10, phone: '+55 11 91234-5678', text: 'Could you please...', time: 'Mon 7:23 AM', active: false, userImg: 'images/users/user11.jpg', badge: 0, status: 'online' },
    ];
    selectedMessages: any[] = [];

    toggleMessageSelection(msg: any): void {
        const index = this.selectedMessages.findIndex(m => m.id === msg.id);
        if (index > -1) {
            this.selectedMessages.splice(index, 1);
        } else {
            this.selectedMessages.push(msg);
        }
    }

    isMessageSelected(msg: any): boolean {
        return this.selectedMessages.some(m => m.id === msg.id);
    }

    toggleContactSelection(contact: any): void {
        const index = this.selectedContacts.findIndex(c => c.id === contact.id);
        if (index > -1) {
            this.selectedContacts.splice(index, 1);
        } else {
            this.selectedContacts.push(contact);
        }
    }

    isContactSelected(contact: any): boolean {
        return this.selectedContacts.some(c => c.id === contact.id);
    }

    addToContact(): void {
        // TODO: Implement actual add logic if needed
        console.log('Adding to contact:', this.selectedContacts);
        this.selectedContacts = [];
    }

    addToContactFromMessages(): void {
        console.log('Adding to contact from messages:', this.selectedMessages);
        this.selectedMessages = [];
    }
}