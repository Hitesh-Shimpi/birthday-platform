export interface SlideItem {
  id: number;
  src: string;
}

export interface BirthdayConfig {
  recipientName: string;
  senderName: string;
  personalMessage: string;
  cakeMusicSrc: string | null;
  memoriesMusicSrc: string | null;
  slides: SlideItem[];
}

export const DEFAULT_BIRTHDAY_CONFIG: BirthdayConfig = {
  recipientName: 'Maya',
  senderName: 'Alex',
  personalMessage:
    'Here is to another year of late-night laughs, spontaneous adventures, and quiet mornings that turn into favorite memories. Thank you for bringing so much warmth and light into every room you walk into. May this next chapter bring you everything you have been wishing for and more.',
  cakeMusicSrc: null,
  memoriesMusicSrc: null,
  slides: [],
};
