// Predefined avatar list. Free (DiceBear avataaars) + Premium (fancier DiceBear styles).
// Premium avatars require Pro subscription.

export interface Avatar {
  id: string;
  url: string;
  gender: "boy" | "girl";
  premium?: boolean;
}

const av = (s: string) =>
  `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(s)}&backgroundColor=b6e3f4,c0aede,d1d4f9,ffd5dc,ffdfbf`;

// Premium styles
const adv = (s: string) =>
  `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(s)}&backgroundColor=ffd5dc,ffdfbf,c0aede,b6e3f4`;
const not = (s: string) =>
  `https://api.dicebear.com/7.x/notionists/svg?seed=${encodeURIComponent(s)}&backgroundColor=b6e3f4,c0aede,d1d4f9,ffd5dc,ffdfbf`;
const lor = (s: string) =>
  `https://api.dicebear.com/7.x/lorelei/svg?seed=${encodeURIComponent(s)}&backgroundColor=ffdfbf,ffd5dc,c0aede,d1d4f9`;
const per = (s: string) =>
  `https://api.dicebear.com/7.x/personas/svg?seed=${encodeURIComponent(s)}&backgroundColor=c0aede,ffd5dc,b6e3f4,d1d4f9`;

export const AVATARS: Avatar[] = [
  // Free — boys
  { id: "b1", gender: "boy", url: av("Aiden") },
  { id: "b2", gender: "boy", url: av("Milan") },
  { id: "b3", gender: "boy", url: av("Oliver") },
  { id: "b4", gender: "boy", url: av("Leo") },
  { id: "b5", gender: "boy", url: av("Jack") },
  { id: "b6", gender: "boy", url: av("Ethan") },
  { id: "b7", gender: "boy", url: av("Noah") },
  { id: "b8", gender: "boy", url: av("Mason") },
  { id: "b9", gender: "boy", url: av("Lucas") },
  { id: "b10", gender: "boy", url: av("Kai") },
  { id: "b11", gender: "boy", url: av("Ali") },
  { id: "b12", gender: "boy", url: av("Omar") },
  { id: "b13", gender: "boy", url: av("Bekzod") },
  { id: "b14", gender: "boy", url: av("Sardor") },
  { id: "b15", gender: "boy", url: av("Jasur") },
  // Free — girls
  { id: "g1", gender: "girl", url: av("Sophia") },
  { id: "g2", gender: "girl", url: av("Mia") },
  { id: "g3", gender: "girl", url: av("Amelia") },
  { id: "g4", gender: "girl", url: av("Luna") },
  { id: "g5", gender: "girl", url: av("Aria") },
  { id: "g6", gender: "girl", url: av("Zoe") },
  { id: "g7", gender: "girl", url: av("Chloe") },
  { id: "g8", gender: "girl", url: av("Layla") },
  { id: "g9", gender: "girl", url: av("Nora") },
  { id: "g10", gender: "girl", url: av("Ivy") },
  { id: "g11", gender: "girl", url: av("Malika") },
  { id: "g12", gender: "girl", url: av("Zarina") },
  { id: "g13", gender: "girl", url: av("Nilufar") },
  { id: "g14", gender: "girl", url: av("Sevara") },
  { id: "g15", gender: "girl", url: av("Dilnoza") },

  // Premium — boys (adventurer/notionists/personas)
  { id: "pb1", gender: "boy", url: adv("Hero"), premium: true },
  { id: "pb2", gender: "boy", url: adv("Warrior"), premium: true },
  { id: "pb3", gender: "boy", url: adv("Ninja"), premium: true },
  { id: "pb4", gender: "boy", url: not("King"), premium: true },
  { id: "pb5", gender: "boy", url: not("Prince"), premium: true },
  { id: "pb6", gender: "boy", url: per("Scholar"), premium: true },
  { id: "pb7", gender: "boy", url: per("CEO"), premium: true },
  { id: "pb8", gender: "boy", url: adv("Champion"), premium: true },
  // Premium — girls
  { id: "pg1", gender: "girl", url: adv("Queen"), premium: true },
  { id: "pg2", gender: "girl", url: adv("Fairy"), premium: true },
  { id: "pg3", gender: "girl", url: lor("Princess"), premium: true },
  { id: "pg4", gender: "girl", url: lor("Angel"), premium: true },
  { id: "pg5", gender: "girl", url: not("Star"), premium: true },
  { id: "pg6", gender: "girl", url: per("Diva"), premium: true },
  { id: "pg7", gender: "girl", url: per("Genius"), premium: true },
  { id: "pg8", gender: "girl", url: lor("Rose"), premium: true },
];

export const randomAvatarUrl = (): string => {
  const free = AVATARS.filter((a) => !a.premium);
  return free[Math.floor(Math.random() * free.length)].url;
};
