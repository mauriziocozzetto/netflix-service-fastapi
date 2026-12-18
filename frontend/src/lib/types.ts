export type TitleType = 'movie' | 'series';

export interface User {
  id: string;
  name: string;
  email: string;
  createdAt?: number;
}

export interface AuthUserResponse extends User {
  accessToken: string;
}

export interface SessionResponse {
  authenticated: boolean;
  user: User | null;
}

export interface Title {
  id: string;
  slug: string;
  name: string;
  description: string;
  year: number;
  ageRating: string;
  duration: string;
  type: TitleType;
  genres: string; // comma separated
  match: number;
  image: string;
  featured: boolean;
  top10Rank: number | null;
  progress: number | null;
  isNew: boolean;
  cast: string;
  creator: string;
}

export interface Episode {
  id: string;
  season: number;
  number: number;
  name: string;
  duration: string;
  description: string;
}

export interface TitleDetail extends Title {
  episodes: Episode[];
  related: Title[];
}

export interface RowsPayload {
  featured: Title | null;
  continueWatching: Title[];
  top10: Title[];
  trending: Title[];
  series: Title[];
  movies: Title[];
  newReleases: Title[];
  becauseYouWatched: Title[];
}
