export type SampleChat = {
  id: string;
  /** Chip label. */
  label: string;
  /** One-line description for screen readers / tooltip. */
  hint: string;
  text: string;
};

/** Realistic order chats used to demo the capture flow. Clearly sample data. */
export const SAMPLE_CHATS: readonly SampleChat[] = [
  {
    id: "lahore-suit",
    label: "Hira · Lahore · 1 suit",
    hint: "A complete order: name, number, full address and price",
    text: [
      "Assalam o alaikum baji",
      "Maroon chiffon 3 piece suit chahiye, Rs 4250 wala",
      "Naam: Hira Saleem",
      "0321-4567890",
      "House 112, Street 9, Block C, Johar Town, Lahore",
      "Size M please, shaam 5 ke baad call karein",
    ].join("\n"),
  },
  {
    id: "karachi-bakery",
    label: "Sana · Karachi · 2 items",
    hint: "Two bakery items with separate prices and a delivery note",
    text: [
      "Hi! Saturday ke liye order karna hai",
      "2 nutella brownie box @ 1200",
      "1 red velvet cake Rs 2400",
      "Name - Sana Iqbal",
      "Address: Flat 7B, Al-Habib Heights, Block 13-D, Gulshan-e-Iqbal, Karachi",
      "+92 333 1234567",
      "Birthday hai, evening tak deliver kar dein plz",
    ].join("\n"),
  },
  {
    id: "isb-messy",
    label: "Messy · Islamabad · no price",
    hint: "A rambling chat with no prices, the parser flags what is missing",
    text: [
      "salam sis",
      "wo black abaya with stone work available hai?? mjhe 1 chahiye L size",
      "aur ek hijab bhi same color",
      "sector G-11/2 street 14 house 23 islamabad",
      "Ayesha Raza",
      "03455556677",
      "COD hoga na? kitne ka total banega",
    ].join("\n"),
  },
];
