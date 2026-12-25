import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

/**
 * The privacy policy (politika privatnosti), required by ZZPL. Keep it true to what the app does:
 * when we store a new kind of personal data, show a field publicly, or add an outside service,
 * update this page and its date.
 */
@Component({
  selector: 'app-privacy',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <article class="ui-container policy">
      <header>
        <h1>Politika privatnosti</h1>
        <p class="date">Važi od {{ effectiveDate }}</p>
        <p class="lead">
          Ovde objašnjavamo koje podatke o vama Šapko čuva, zašto, ko ih vidi i kako možete da ih vidite, ispravite ili
          obrišete. Trudimo se da čuvamo samo ono što je potrebno da biste mogli da udomite, pronađete ili pomognete
          ljubimcu.
        </p>
      </header>

      <section aria-labelledby="who">
        <h2 id="who">Ko je rukovalac podacima</h2>
        <p>
          Rukovalac vašim podacima o ličnosti je <strong>{{ controller }}</strong>. Za sva pitanja o privatnosti i za
          zahteve u vezi sa vašim podacima pišite na <a [href]="'mailto:' + contact">{{ contact }}</a>.
        </p>
      </section>

      <section aria-labelledby="what">
        <h2 id="what">Koje podatke čuvamo</h2>
        <h3>Nalog</h3>
        <p>
          Email adresu, ime i prezime, grad i, ako ga unesete, broj telefona. Lozinku ne čuvamo, već samo njen
          šifrovani otisak iz kog se lozinka ne može pročitati.
        </p>
        <h3>Oglasi i prijave</h3>
        <p>
          Kad objavite oglas za udomljavanje, prijavu izgubljenog ili pronađenog ljubimca ili poziv za hitnu pomoć,
          čuvamo ono što unesete: podatke o ljubimcu, opis, grad, kontakt telefon za oglas, rok i fotografije. Ako na
          mapi označite mesto, čuvamo i njegove koordinate. Iz fotografija uklanjamo skrivene podatke (EXIF), uključujući
          GPS lokaciju na kojoj su snimljene.
        </p>
        <h3>Registar donora krvi</h3>
        <p>
          Kad prijavite ljubimca kao donora, čuvamo podatke o ljubimcu (vrsta, ime, starost, težina, pol, rasa), krvnu
          grupu, datum poslednje donacije i vaš pristanak.
        </p>
        <h3>Tehnički podaci</h3>
        <p>
          Server beleži IP adresu i osnovne podatke o zahtevima, radi bezbednosti i otklanjanja grešaka. Da biste ostali
          prijavljeni, vaš pregledač čuva podatke za prijavu u lokalnoj memoriji (local storage). Ne koristimo kolačiće
          za praćenje, reklame ni analitiku.
        </p>
      </section>

      <section aria-labelledby="why">
        <h2 id="why">Zašto ih čuvamo i na osnovu čega</h2>
        <ul>
          <li>
            <strong>Nalog, oglasi i prijave</strong> postoje da bismo vam pružili uslugu koju ste zatražili otvaranjem
            naloga (izvršenje ugovora, član 12. stav 1. tačka 2) Zakona o zaštiti podataka o ličnosti).
          </li>
          <li>
            <strong>Registar donora i obaveštenja</strong> emailom kad je potrebna krv koja odgovara vašem ljubimcu
            zasnivaju se na vašem pristanku (član 12. stav 1. tačka 1)). Pristanak možete povući kad god želite:
            pauzirajte ili obrišite prijavu na stranici <a routerLink="/moj-nalog">Moj nalog</a>.
          </li>
          <li>
            <strong>Email za potvrdu adrese</strong> šaljemo jer je deo otvaranja naloga.
          </li>
          <li>
            <strong>Serverske zapise</strong> čuvamo zbog našeg legitimnog interesa da zaštitimo Šapko od zloupotrebe
            (član 12. stav 1. tačka 6)).
          </li>
        </ul>
        <p>Vaše podatke ne prodajemo i ne koristimo ih za reklame.</p>
      </section>

      <section aria-labelledby="see">
        <h2 id="see">Ko vidi vaše podatke</h2>
        <ul>
          <li>
            <strong>Svi posetioci</strong> vide oglase: fotografije, opis, grad, ime koje ste naveli i približnu
            lokaciju, zaokruženu na stotinak metara.
          </li>
          <li>
            <strong>Samo prijavljeni korisnici</strong> vide vaš telefon i email, i kontakt telefon oglasa, da bi mogli da
            vam se jave.
          </li>
          <li>
            <strong>Registar donora nije javan.</strong> Vide ga samo verifikovani veterinari i administratori Šapka:
            vaše ime, grad, telefon i email i podatke o ljubimcu.
          </li>
          <li>
            <strong>Administratori Šapka</strong> mogu da vide podatke kada je to potrebno za održavanje i uklanjanje
            sadržaja koji krši pravila.
          </li>
        </ul>
      </section>

      <section aria-labelledby="processors">
        <h2 id="processors">Usluge koje koristimo</h2>
        <p>Podatke obrađuju i ove kompanije, samo za potrebe Šapka:</p>
        <ul>
          <li><strong>Hetzner Online GmbH</strong> (Nemačka): server i baza podataka, u Evropskoj uniji.</li>
          <li><strong>Vercel Inc.</strong> (SAD): isporuka web stranica; vidi vašu IP adresu i tehničke podatke zahteva.</li>
          <li><strong>Resend</strong> (SAD): slanje emailova; vidi vašu email adresu i sadržaj poruke.</li>
          <li>
            <strong>OpenStreetMap Foundation</strong> (Ujedinjeno Kraljevstvo): prikaz mape i određivanje grada kada
            označite mesto na mapi; vidi vašu IP adresu i izabrane koordinate.
          </li>
        </ul>
        <p>
          Kada se podaci prenose u SAD, prenos se obavlja uz mere zaštite koje Zakon o zaštiti podataka o ličnosti
          predviđa, kao što su standardne ugovorne klauzule.
        </p>
      </section>

      <section aria-labelledby="keep">
        <h2 id="keep">Koliko dugo ih čuvamo</h2>
        <p>
          Podatke čuvamo dok imate nalog. Oglas zatvarate sami, na stranici Moj nalog; ako želite da ga potpuno uklonimo,
          zajedno sa fotografijama, pišite nam na <a [href]="'mailto:' + contact">{{ contact }}</a>. Prijavu donora
          brišete sami, i brišemo je odmah. Kada obrišete nalog, odmah i trajno brišemo i sve što mu pripada: oglase,
          fotografije, ljubimce i prijave donora. Serverske zapise čuvamo samo onoliko koliko je potrebno za bezbednost.
        </p>
      </section>

      <section aria-labelledby="rights">
        <h2 id="rights">Vaša prava</h2>
        <p>Imate pravo da:</p>
        <ul>
          <li>saznate koje podatke o vama čuvamo i dobijete njihovu kopiju;</li>
          <li>ispravite netačne podatke (ime, telefon i grad menjate sami na stranici Moj nalog);</li>
          <li>
            obrišete svoje podatke: nalog brišete sami, na dnu stranice <a routerLink="/moj-nalog">Moj nalog</a>;
          </li>
          <li>ograničite obradu, dobijete podatke u prenosivom obliku i uložite prigovor na obradu;</li>
          <li>povučete pristanak, bez uticaja na obradu pre povlačenja.</li>
        </ul>
        <p>
          Zahtev pošaljite na <a [href]="'mailto:' + contact">{{ contact }}</a>. Odgovorićemo najkasnije u roku od 30
          dana. Ako smatrate da vaše podatke obrađujemo protivno zakonu, možete podneti pritužbu Povereniku za informacije
          od javnog značaja i zaštitu podataka o ličnosti
          (<a href="https://www.poverenik.rs" target="_blank" rel="noopener">www.poverenik.rs</a>).
        </p>
      </section>

      <section aria-labelledby="changes">
        <h2 id="changes">Izmene</h2>
        <p>
          Kada promenimo ovu politiku, novu verziju objavljujemo na ovoj stranici, sa datumom od kog važi.
        </p>
      </section>
    </article>
  `,
  styles: [`
    :host { display: block; }
    .policy { max-width: 760px; padding-top: 40px; padding-bottom: 72px; display: flex; flex-direction: column; gap: 32px; }
    header { display: flex; flex-direction: column; gap: 10px; }
    h1 { margin: 0; font-size: clamp(1.8rem, 4vw, 2.5rem); letter-spacing: -0.03em; }
    h2 { margin: 0 0 12px; font-size: 22px; letter-spacing: -0.02em; }
    h3 { margin: 16px 0 6px; font-size: 17px; }
    p, li { font-size: 16px; line-height: 1.65; }
    p { margin: 0 0 10px; }
    ul { margin: 0 0 10px; padding-left: 22px; display: flex; flex-direction: column; gap: 8px; }
    .date { margin: 0; font-size: 14px; color: var(--text-muted); }
    .lead { margin: 0; font-size: 18px; color: var(--text-muted); }
    a { color: var(--primary); }
    @media (max-width: 720px) {
      .policy { padding-top: 24px; padding-bottom: 40px; gap: 24px; }
    }
  `],
})
export class PrivacyComponent {
  protected readonly effectiveDate = '23. decembra 2026.';
  protected readonly controller = 'Codecraft Solutions DOO';
  protected readonly contact = 'kontakt@sapko.rs';
}
