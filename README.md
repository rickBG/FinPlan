# Il mio piano finanziario — PWA iPhone

App web installabile su iPhone dalla schermata Home. I dati sono salvati localmente nel browser tramite `localStorage`: non vengono inviati a server e non c'è collegamento automatico alla banca.

## Pubblicazione su GitHub Pages

1. Crea un repository GitHub (es. `piano-finanziario`).
2. Carica tutti i file e le cartelle di questo progetto nella radice del repository.
3. Vai in **Settings → Pages**.
4. In **Build and deployment**, seleziona **GitHub Actions**.
5. Vai in **Actions** e attendi il completamento di `Deploy PWA to GitHub Pages`.
6. Apri l'URL pubblicato, che sarà simile a `https://TUO-UTENTE.github.io/piano-finanziario/`.

A ogni successivo push sul branch `main`, GitHub ricompila e ripubblica automaticamente la PWA.

## Installazione su iPhone

1. Apri l'URL pubblicato con **Safari** su iPhone.
2. Tocca **Condividi**.
3. Seleziona **Aggiungi alla schermata Home**.
4. Conferma con **Aggiungi**. L'app apparirà come icona e si aprirà in modalità standalone.

## Funzioni incluse nella prima versione

- Dashboard mensile con saldo, entrate e uscite.
- Inserimento manuale di entrate e spese con categoria e data.
- Grafico sintetico delle spese per categoria.
- Budget mensili per categoria.
- Monitoraggio finanziamenti: rata, debito residuo e prossima scadenza.
- Esportazione movimenti CSV.
- Backup e ripristino JSON.
- Cache offline tramite service worker.

## Note importanti

- Questa prima versione non si collega ai conti bancari e non aggiorna automaticamente saldi o investimenti.
- I dati sono locali al browser/dispositivo. Cancellare i dati di Safari può eliminarli: esporta regolarmente un backup JSON.
- Per usare la PWA su più dispositivi o avere sincronizzazione cloud servirà aggiungere un backend e autenticazione.
- Prima di inserire dati finanziari reali, considera che il backup JSON contiene informazioni personali: conservalo in un luogo sicuro.
