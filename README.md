# Forgeline Global Establishment: website

A one-page, scroll-driven company website for **Forgeline Global Establishment**
(مؤسسة فورج لاين العالمية). It is a plain static site with no build step, so GitHub Pages
can host it directly from this repository.

## Publish on GitHub Pages

1. Push this folder to a GitHub repository (branch `main`).
2. In the repository, open **Settings → Pages**.
3. Under **Build and deployment → Source**, choose **GitHub Actions**.
4. The included workflow (`.github/workflows/pages.yml`) publishes the site on every push to `main`.
   The live address appears in the **Actions** run and on the Pages settings screen, usually
   `https://<user-or-org>.github.io/<repo-name>/`.

If you prefer not to use Actions, you can pick **Deploy from a branch → main → / (root)** instead.
The site works either way, because every path is relative and `.nojekyll` is included.

### Custom domain (optional)

Add the domain under **Settings → Pages → Custom domain**. GitHub then creates a `CNAME` file and
explains the DNS records to set. Turn on **Enforce HTTPS** once the certificate is issued.

## Before going live

Replace the placeholders in `index.html` (search for `[`):

| Placeholder | Where |
| --- | --- |
| `[City / Address]` | Contact section, "Location" |
| `[Phone Number]` and `tel:[PHONE]` | Contact section, "Phone" |
| `[Email Address]` and `mailto:[EMAIL]` | Contact section, "Email" |
| `data-email="[EMAIL]"` | The quote form; requests are emailed here |

The quote form needs no server. It opens the visitor's email app with the request filled in.

## Preview locally

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## Structure

```
index.html            all page content
assets/css/style.css  design and responsive layout
assets/js/main.js     scroll story, parallax, hover and cursor effects
assets/vendor/        GSAP, ScrollTrigger and Lenis, stored locally (no CDN)
assets/img/           photography and logo, taken from the company profile
.github/workflows/    GitHub Pages deployment
```

## Notes

- **Motion:** visitors who set "reduce motion" on their device get a calm version, with no
  preloader, parallax or animated text.
- **Mobile:** the horizontal product reel becomes a swipeable carousel, and the custom cursor
  and hover image previews are switched off on touch screens.
- **Without JavaScript:** all content stays readable.
