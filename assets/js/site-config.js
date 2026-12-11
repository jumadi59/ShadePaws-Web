/**
 * Shade Paws Landing Page — Central Configuration
 *
 * Update links and `releaseStage` here when store pages go live:
 * - "coming-soon": shows pre-release badges & active links if provided
 * - "released":    switches CTA copy to live download / play labels
 */
window.SHADEPAWS_CONFIG = {
  releaseStage: "coming-soon",
  trailerYoutubeId: "5l8VpNNWCjc",
  trailerYoutubeUrl: "https://youtu.be/5l8VpNNWCjc",
  packageId: "com.jumboxstudio.game.shadepaws",
  contactEmail: "support@jumboxstudio.com",
  studioName: "Jumbox Studio",
  stats: {
    levels: 60,
    worlds: 4,
  },
  // Leave empty ("") while store listing is not yet published.
  // Once published, paste the full https:// URL and buttons become active automatically!
  stores: {
    googlePlay: "https://play.google.com/store/apps/details?id=com.jumboxstudio.game.shadepaws",
    steam: "",
    appStore: "",
    microsoftStore: "https://apps.microsoft.com/store/detail/9NXFF0SMRP22?cid=DevShareMCLPCS",
  },
  socials: {
    youtube: "https://www.youtube.com/@Jumbox.Studio",
    instagram: "",
    tiktok: "",
    x: "",
  },
};
