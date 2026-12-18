// Видео для онлайн-просмотра.
// Показывать чужие фильмы без лицензии нельзя, поэтому в демо каждому фильму
// подставляется один из открытых фильмов Blender Foundation (лицензия CC BY).
// В реальном кинотеатре здесь будет ссылка на лицензированный поток (HLS/DASH) с вашего CDN.

export interface Stream {
  title: string;
  sources: string[]; // если первый источник недоступен, плеер переключится на следующий
}

const FALLBACK = 'https://upload.wikimedia.org/wikipedia/commons/transcoded/c/c0/Big_Buck_Bunny_4K.webm/Big_Buck_Bunny_4K.webm.720p.vp9.webm';

const STREAMS: Stream[] = [
  { title: 'Sintel (2010)', sources: ['https://archive.org/download/Sintel/sintel-2048-surround_512kb.mp4', 'https://download.blender.org/durian/trailer/sintel_trailer-720p.mp4'] },
  { title: 'Tears of Steel (2012)', sources: ['https://archive.org/download/Tears-of-Steel/tears_of_steel_720p.mp4', FALLBACK] },
  { title: 'Big Buck Bunny (2008)', sources: ['https://archive.org/download/BigBuckBunny_124/Content/big_buck_bunny_720p_surround.mp4', FALLBACK] },
  { title: 'Elephants Dream (2006)', sources: ['https://archive.org/download/ElephantsDream/ed_hd.mp4', FALLBACK] },
];

export const streamFor = (movieId: number): Stream => STREAMS[movieId % STREAMS.length];

export const CREDITS = 'Демо-видео: Blender Foundation, CC BY 3.0 (blender.org)';
