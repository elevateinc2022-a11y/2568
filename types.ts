
export interface ResearchPaper {
  id: string;
  title: string;
  author: string;
  date: string;
  abstract: string;
  tags: string[];
  imageUrl?: string;
  pdfUrl?: string;
  videoUrl?: string;
  sourceUrl?: string; // where the paper was originally published
  license?: string;   // e.g. "CC BY 4.0" (see utils/licenses.ts)
  sourceJournal?: string; // journal/publisher it first appeared in, for reprint credit
}



export interface Event {

  id: string;

  title: string;

  date: string;

  location: string;

  description: string;

}



export interface FAQ {



  id: string;



  question: string;



  answer: string;



}







export interface GlobalConference {















  id: string;















  created_at: string;















  title: string;



  date: string;



  location: string;



  description: string;



  link: string;



}







export interface ChatMessage {



  role: 'user' | 'model';



  text: string;



  timestamp: Date;



}



export enum Page {
  HOME = 'home',
  ABOUT = 'about',
  RESEARCH = 'research',
  EVENTS = 'events',
  MEMBERSHIP = 'membership',
  CONTACT = 'contact',
  PRIVACY = 'privacy',
  FAQ = 'faq',
}