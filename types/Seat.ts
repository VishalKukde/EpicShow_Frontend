export type SeatStatus = "available" | "selected" | "sold" | "locked";

export type SeatRow = {
  row: string;
  seats: Seat[];
  /** Grid width of the hall, and the columns followed by a walkway. */
  columns?: number;
  aisles?: number[];
};

export type Seat = {
  id: string; // Row
  number: number;
  price: number;
  status: SeatStatus;
  /** Position in the row's grid; gaps between columns are empty floor. */
  col?: number;
};
