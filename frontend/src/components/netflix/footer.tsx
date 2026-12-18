import { Facebook, Instagram, Twitter, Youtube } from 'lucide-react';

const LINK_COLUMNS: string[][] = [
  ['Audiodescrizione', 'Centro assistenza', 'Carte regalo', 'Media center'],
  ['Relations con gli investitori', 'Lavora con noi', 'Termini di utilizzo', 'Privacy'],
  ['Note legali', 'Preferenze sui cookie', "Informazioni sull'azienda", 'Contattaci'],
  ['Test di velocità', 'Avvisi legali', 'Solo su NEXTFLIX', 'App per smartphone'],
];

const SOCIALS = [
  { icon: Facebook, label: 'Facebook' },
  { icon: Instagram, label: 'Instagram' },
  { icon: Twitter, label: 'Twitter' },
  { icon: Youtube, label: 'YouTube' },
];

export function Footer() {
  return (
    <footer className="mt-auto w-full px-4 pb-10 pt-12 text-[#808080] md:px-12">
      <div className="mb-6 flex items-center gap-5">
        {SOCIALS.map(({ icon: Icon, label }) => (
          <a
            key={label}
            href="#"
            aria-label={label}
            onClick={(e) => e.preventDefault()}
            className="transition-colors hover:text-white"
          >
            <Icon className="h-5 w-5" />
          </a>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-3 md:grid-cols-4">
        {LINK_COLUMNS.map((column, i) => (
          <ul key={i} className="space-y-3 text-[13px]">
            {column.map((link) => (
              <li key={link}>
                <a
                  href="#"
                  onClick={(e) => e.preventDefault()}
                  className="hover:underline"
                >
                  {link}
                </a>
              </li>
            ))}
          </ul>
        ))}
      </div>

      <div className="mt-8">
        <p className="text-[13px]">Codice di servizio: 1999-NX</p>
        <p className="mt-3 text-[13px]">© 2025 NEXTFLIX — Tutti i contenuti sono di fantasia.</p>
      </div>
    </footer>
  );
}
