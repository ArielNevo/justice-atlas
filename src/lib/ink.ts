/** גוון כהה של צבע מהפלטה, לטקסט על רקע בהיר: שומר על הזיהוי ועומד בניגודיות AA */
export const ink = (color: string) => `color-mix(in srgb, ${color} 45%, #102a43)`;
