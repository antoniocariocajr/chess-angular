import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface GameState {
  id: string;
  fen: string;
  activeColor: string;
  status: string;
  inCheck: boolean;
  lastMoveUci: string | null;
  botNext: boolean;
}

export interface LegalMoves {
  moves: string[];
}

export interface Move {
  color: string;
  uci: string;
}

@Injectable({
  providedIn: 'root'
})
export class ChessService {
  private http = inject(HttpClient);
  private apiUrl = '/api/chess';

  constructor() { }

  initGame(): Observable<GameState> {
    return this.http.post<GameState>(`${this.apiUrl}/init`, {});
  }

  getGame(id: string): Observable<GameState> {
    return this.http.get<GameState>(`${this.apiUrl}/${id}`);
  }

  getLegalMoves(id: string, square: string): Observable<LegalMoves> {
    return this.http.get<LegalMoves>(`${this.apiUrl}/${id}/legal-moves?square=${square}`);
  }

  makeMove(id: string, move: Move): Observable<GameState> {
    return this.http.post<GameState>(`${this.apiUrl}/${id}/move`, move);
  }

  makeBotMove(id: string, depth: number = 10): Observable<GameState> {
    return this.http.post<GameState>(`${this.apiUrl}/${id}/bot/move?depth=${depth}`, {});
  }
}
