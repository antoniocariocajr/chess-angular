import { Injectable, computed, signal } from '@angular/core';
import { GameState } from './chess';

@Injectable({
    providedIn: 'root'
})
export class GameStateService {
    // Core state signal
    readonly gameState = signal<GameState | null>(null);

    // Derived signals
    readonly fen = computed(() => this.gameState()?.fen || '');

    readonly turn = computed(() => {
        const fen = this.fen();
        if (!fen) return '';
        return fen.split(' ')[1] === 'w' ? 'White' : 'Black';
    });

    readonly halfMoveClock = computed(() => {
        const fen = this.fen();
        if (!fen) return 0;
        return parseInt(fen.split(' ')[4] || '0', 10);
    });

    readonly fullMoveNumber = computed(() => {
        const fen = this.fen();
        if (!fen) return 1;
        return parseInt(fen.split(' ')[5] || '1', 10);
    });

    readonly inCheck = computed(() => this.gameState()?.inCheck || false);

    readonly status = computed(() => this.gameState()?.status || 'UNKNOWN');

    readonly capturedPieces = computed(() => {
        const fen = this.fen();
        if (!fen) return { whiteValuable: [], blackValuable: [] };

        const boardPart = fen.split(' ')[0];
        const presentPieces = {
            p: 0, n: 0, b: 0, r: 0, q: 0, // black pieces
            P: 0, N: 0, B: 0, R: 0, Q: 0  // white pieces
        };

        for (const char of boardPart) {
            if (presentPieces.hasOwnProperty(char)) {
                presentPieces[char as keyof typeof presentPieces]++;
            }
        }

        // Standard starting counts
        const startingCounts = {
            p: 8, n: 2, b: 2, r: 2, q: 1,
            P: 8, N: 2, B: 2, R: 2, Q: 1
        };

        const capturedWhite: string[] = [];
        const capturedBlack: string[] = [];

        // Calculate missing white pieces (Uppercase are white on board)
        // If present < start, difference is captured
        // Wait, captured pieces are the ones OFF the board. 
        // If I have 7 White Pawns (P), 1 White Pawn was captured by Black. 
        // So "Captured Pieces" usually means "Pieces displayed on the side of the opponent who captured them".
        // e.g. Side of board showing "Black captured: [P]" means White lost a Pawn.

        // Captured White Pieces (displayed for Black)
        (['P', 'N', 'B', 'R', 'Q'] as const).forEach(p => {
            const count = startingCounts[p] - presentPieces[p];
            for (let i = 0; i < count; i++) capturedWhite.push(p);
        });

        // Captured Black Pieces (displayed for White)
        (['p', 'n', 'b', 'r', 'q'] as const).forEach(p => {
            const count = startingCounts[p] - presentPieces[p];
            for (let i = 0; i < count; i++) capturedBlack.push(p);
        });

        return {
            whiteValuable: capturedWhite, // White pieces that are gone
            blackValuable: capturedBlack  // Black pieces that are gone
        };
    });

    // We'll store history simply as a list of previously seen FENs or moves if available.
    // Since we only get 'lastMoveUci', we might need to accumulate them or fetch history.
    // For now, let's just expose a way to add moves to a local list.
    readonly moveHistory = signal<string[]>([]);

    updateState(newState: GameState) {
        this.gameState.set(newState);
        if (newState.lastMoveUci) {
            // This is a naive history, just appending last moves.
            // Ideally backend sends full history.
            // We'll rely on this for now, but duplicates might be an issue on re-fetch.
            // We can improve this unique check or index later.
            this.moveHistory.update(history => {
                const last = history[history.length - 1];
                if (last !== newState.lastMoveUci) {
                    return [...history, newState.lastMoveUci!];
                }
                return history;
            });
        }
    }
}
