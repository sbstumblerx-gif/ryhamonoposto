import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/mika-on-ryhamonoposto")({
  head: () => ({
    meta: [
      { title: "Mikä on RyhäMonoposto? | RyhäMonoposto" },
      {
        name: "description",
        content: "RyhäMonoposto on suomalainen virtuaalinen Formula-kilpailusarja ja yhteisö. Tutustu kilpailuihin, kuljettajiin, tiimeihin ja sarjan tilastoihin."
      },
      { property: "og:title", content: "Mikä on RyhäMonoposto? | RyhäMonoposto" },
      {
        property: "og:description",
        content: "Tutustu RyhäMonopostoon, sen kilpailuihin, kuljettajiin, tiimeihin ja yhteisöön."
      },
      { property: "og:type", content: "article" }
    ]
  }),
  component: AboutRyhaMonoposto
});

function AboutRyhaMonoposto() {
  return (
    <article className="mx-auto max-w-4xl px-4 py-10 md:py-16">
      <Link to="/" className="text-xs uppercase tracking-widest text-muted-foreground hover:text-primary">
        ← Etusivulle
      </Link>

      <header className="mt-6 border-b border-primary/40 pb-6">
        <p className="font-display text-xs uppercase tracking-[0.3em] text-primary">RyhäMonoposto</p>
        <h1 className="mt-3 font-display text-3xl uppercase tracking-wider md:text-5xl">
          Mikä on RyhäMonoposto?
        </h1>
        <p className="mt-4 max-w-3xl text-lg leading-relaxed text-muted-foreground">
          RyhäMonoposto on suomalainen virtuaalinen Formula-kilpailusarja ja yhteisö,
          jossa kuljettajat kilpailevat, tiimit rakentavat omaa menestystään ja kausien
          tapahtumat tallentuvat yhteiseen kilpailuhistoriaan.
        </p>
      </header>

      <div className="prose prose-invert mt-8 max-w-none space-y-8">
        <section>
          <h2 className="font-display text-xl uppercase tracking-widest text-primary">Kilpailut ja kaudet</h2>
          <p className="mt-3 leading-relaxed text-muted-foreground">
            RyhäMonoposton toiminta rakentuu kilpailuviikonloppujen ja kausien ympärille.
            Sivustolta voi seurata kilpailukalenteria, kilpailujen tuloksia ja kausien
            etenemistä sekä palata aiempien kilpailujen tietoihin.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl uppercase tracking-widest text-primary">Kuljettajat ja tiimit</h2>
          <p className="mt-3 leading-relaxed text-muted-foreground">
            Kuljettaja- ja tiimisivut kokoavat yhteen osallistujien tiedot, saavutukset
            ja kilpailuhistorian. Tilastot auttavat vertailemaan suorituksia sekä
            yksittäisillä kausilla että pidemmällä aikavälillä.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl uppercase tracking-widest text-primary">Uutiset ja yhteisö</h2>
          <p className="mt-3 leading-relaxed text-muted-foreground">
            RyhäMonoposto-sivusto toimii sarjan tietokeskuksena: sieltä löytyvät
            ajankohtaiset uutiset, kilpailutiedot, kuljettajat, tiimit ja tilastot.
            Sarjan kilpailuvideoita julkaistaan myös YouTubessa.
          </p>
        </section>
      </div>

      <nav aria-label="Tutustu RyhäMonopostoon" className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {[
          { to: "/kilpailut", label: "Kilpailut" },
          { to: "/kuljettajat", label: "Kuljettajat" },
          { to: "/tiimit", label: "Tiimit" },
          { to: "/uutiset", label: "Uutiset" },
          { to: "/tilastot", label: "Tilastot" }
        ].map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className="card-dark p-4 font-display text-sm uppercase tracking-widest transition hover:border-primary hover:text-primary"
          >
            {item.label} →
          </Link>
        ))}
      </nav>
    </article>
  );
}
