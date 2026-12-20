import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-messages',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="container page-header">
      <h1>Messages</h1>
      <p class="muted">Contract and direct collaboration threads persisted in Render PostgreSQL.</p>

      @if (error()) {
        <div class="error-banner" style="margin-top:0.75rem;">{{ error() }}</div>
      }

      <div class="msg-layout">
        <aside class="card conv-list">
          <h3 style="margin:0 0 0.75rem;">Conversations</h3>
          @for (c of conversations(); track c.id) {
            <button
              class="conv-item"
              [class.active]="selectedId() === c.id"
              (click)="selectConversation(c.id)"
            >
              <strong>{{ c.title || 'Direct Thread' }}</strong>
              <span class="muted" style="font-size:0.8rem;">{{ c.type }}</span>
            </button>
          } @empty {
            <p class="muted" style="font-size:0.9rem;">No conversations yet. Hiring creates one automatically.</p>
          }
        </aside>

        <section class="card msg-panel">
          @if (!selectedId()) {
            <div class="empty-state">Select a conversation to view messages.</div>
          } @else {
            <div class="msg-scroll">
              @for (m of messages(); track m.id) {
                <div class="bubble" [class.mine]="m.senderId === auth.currentUser()?.id">
                  <div class="bubble-meta">{{ m.sender?.firstName }} {{ m.sender?.lastName }}</div>
                  <div>{{ m.content }}</div>
                </div>
              } @empty {
                <p class="muted">No messages yet. Say hello!</p>
              }
            </div>
            <div class="msg-compose">
              <input
                class="input"
                [(ngModel)]="draft"
                placeholder="Write a message..."
                (keyup.enter)="send()"
              />
              <button class="btn btn-teal" (click)="send()" [disabled]="!draft.trim()">Send</button>
            </div>
          }
        </section>
      </div>
    </div>
  `,
  styles: [`
    .msg-layout {
      display: grid;
      grid-template-columns: 280px 1fr;
      gap: 1rem;
      margin-top: 1.15rem;
    }
    @media (max-width: 780px) {
      .msg-layout { grid-template-columns: 1fr; }
    }
    .conv-list { display: flex; flex-direction: column; gap: 0.45rem; }
    .conv-item {
      text-align: left;
      border: 1px solid var(--color-border);
      background: transparent;
      color: var(--color-text);
      border-radius: 10px;
      padding: 0.65rem 0.85rem;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      gap: 0.15rem;
    }
    .conv-item.active { border-color: var(--color-accent); background: rgba(69,130,255,0.08); }
    .msg-panel { display: flex; flex-direction: column; min-height: 360px; justify-content: space-between; gap: 0.85rem; }
    .msg-scroll { display: flex; flex-direction: column; gap: 0.6rem; max-height: 340px; overflow-y: auto; }
    .bubble {
      align-self: flex-start;
      max-width: 78%;
      background: var(--color-bg);
      border: 1px solid var(--color-border);
      padding: 0.55rem 0.85rem;
      border-radius: 12px;
    }
    .bubble.mine { align-self: flex-end; background: var(--color-primary); color: #fff; border-color: transparent; }
    .bubble-meta { font-size: 0.72rem; opacity: 0.75; margin-bottom: 0.15rem; }
    .msg-compose { display: flex; gap: 0.6rem; }
  `],
})
export class MessagesComponent implements OnInit {
  conversations = signal<any[]>([]);
  messages = signal<any[]>([]);
  selectedId = signal<string>('');
  error = signal('');
  draft = '';

  constructor(private api: ApiService, public auth: AuthService) {}

  ngOnInit() {
    this.api.getConversations().subscribe({
      next: (res) => {
        this.conversations.set(res.data);
        if (res.data.length > 0) this.selectConversation(res.data[0].id);
      },
      error: (err) => this.error.set(err?.error?.message || 'Could not load conversations.'),
    });
  }

  selectConversation(id: string) {
    this.selectedId.set(id);
    this.api.getMessages(id).subscribe({
      next: (res) => this.messages.set(res.data),
      error: (err) => this.error.set(err?.error?.message || 'Could not load messages.'),
    });
  }

  send() {
    const content = this.draft.trim();
    if (!content || !this.selectedId()) return;
    this.draft = '';
    this.api.sendMessage(this.selectedId(), content).subscribe({
      next: (res) => this.messages.update((list) => [...list, res.data]),
      error: (err) => this.error.set(err?.error?.message || 'Could not send message.'),
    });
  }
}
