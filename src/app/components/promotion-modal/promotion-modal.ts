import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
    selector: 'app-promotion-modal',
    standalone: true,
    imports: [CommonModule],
    templateUrl: './promotion-modal.html',
    styleUrl: './promotion-modal.css'
})
export class PromotionModalComponent {
    @Input() isOpen: boolean = false;
    @Input() color: string = 'w';
    @Output() promote = new EventEmitter<string>(); // 'q', 'r', 'b', 'n'
    @Output() cancel = new EventEmitter<void>();

    select(piece: string) {
        this.promote.emit(piece);
    }

    close() {
        this.cancel.emit();
    }
}
