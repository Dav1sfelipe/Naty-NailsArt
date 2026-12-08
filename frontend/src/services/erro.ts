export class ApiError extends Error {
  constructor(public status: number, message: string, public campos?: Record<string, string>) {
    super(message);
  }
}
