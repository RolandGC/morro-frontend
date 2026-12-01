export function formatDate( dateString: string): string {
    const date = new Date(dateString);

    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();

    return `${day}/${month}/${year}`;
}

export function formatDateTime(dateString: string): string {
    const date = new Date(dateString);

    if (Number.isNaN(date.getTime())) return "—";

    const datePart = formatDate(dateString);
    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");

    return `${datePart} ${hours}:${minutes}`;
}