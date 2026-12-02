/* Configuration du site (aucun secret ici : ce fichier est public).
   crmEndpoint        : URL HTTPS qui reçoit les demandes du formulaire de contact (POST JSON) et les enregistre dans le CRM MFM.
   newsletterEndpoint : URL HTTPS qui reçoit les inscriptions aux nouvelles du parcours (POST JSON).
   dataEndpoint       : futur endpoint public de Marine Ford OS renvoyant le même format que data/site.json.
                        Vide : le site utilise les données embarquées, générées depuis data/site.json.
   Tant qu'une adresse est vide, le formulaire concerné l'indique clairement et n'envoie rien. */
window.SITE_CONFIG = {
  crmEndpoint: "",
  crmName: "MFM",
  newsletterEndpoint: "",
  dataEndpoint: "",
  contactEmail: "marinefordmanagement@gmail.com"
};
