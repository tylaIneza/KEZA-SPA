// The WhatsApp number is never hard-coded: every caller passes the number loaded from SiteSetting.

export function whatsappLink(number: string, text?: string): string {
  const digits = number.replace(/\D/g, "");
  const base = `https://wa.me/${digits}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

export type BookingMessageInput = {
  name: string;
  service: string;
  reference: string;
  date: string; // already formatted for display
  time: string;
  location: string;
};

const templates: Record<string, (b: BookingMessageInput) => string> = {
  en: (b) =>
    `Hello KEZA SPA, I have submitted a booking request.\n\nName: ${b.name}\nService: ${b.service}\nBooking reference: ${b.reference}\nDate: ${b.date}\nTime: ${b.time}\nLocation: ${b.location}\n\nPlease confirm my appointment. Thank you.`,
  fr: (b) =>
    `Bonjour KEZA SPA, j'ai envoyé une demande de réservation.\n\nNom : ${b.name}\nService : ${b.service}\nRéférence : ${b.reference}\nDate : ${b.date}\nHeure : ${b.time}\nLieu : ${b.location}\n\nMerci de confirmer mon rendez-vous.`,
  rw: (b) =>
    `Muraho KEZA SPA, nohereje ubusabe bwo gufata umwanya.\n\nAmazina: ${b.name}\nSerivisi: ${b.service}\nNimero y'ubusabe: ${b.reference}\nItariki: ${b.date}\nIsaha: ${b.time}\nAho serivisi izabera: ${b.location}\n\nMwanyemereza gahunda yanjye. Murakoze.`,
};

export function bookingMessage(locale: string, b: BookingMessageInput): string {
  return (templates[locale] ?? templates.en)(b);
}

export const genericMessages: Record<string, string> = {
  en: "Hello KEZA SPA, I would like to book an appointment.",
  fr: "Bonjour KEZA SPA, je souhaite prendre un rendez-vous.",
  rw: "Muraho KEZA SPA, nifuza gufata umwanya.",
};

export function serviceMessage(locale: string, service: string, price: string): string {
  if (locale === "fr") return `Bonjour KEZA SPA, je suis intéressé(e) par : ${service} (${price}).`;
  if (locale === "rw") return `Muraho KEZA SPA, nshishikajwe na serivisi: ${service} (${price}).`;
  return `Hello KEZA SPA, I am interested in: ${service} (${price}).`;
}
