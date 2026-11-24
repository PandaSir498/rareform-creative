# RareForm Creative

A creative studio website with separate page views, built from one organized HTML file.

## Main website

The project has one HTML file: `index.html`. It contains the public website, project detail dialog, and an inert template for the local project editor. Its public page views are:

| Page | Link | Content |
| --- | --- | --- |
| Home | `index.html#home` | Studio introduction and artwork |
| Work | `index.html#work` | Published projects and category filters |
| Services | `index.html#services` | Design, identity, graphics, and video |
| Studio | `index.html#studio` | Studio approach, makers, principles, and process |
| Contact | `index.html#contact` | Project inquiry form and contact details |

Navigation shows one page at a time. Work displays only the portfolio, Services displays only services, Studio displays only studio content, and Contact displays only contact content. The logo opens Home. Back, Forward, refresh, and copied hash links select the matching page. Nested links such as `#video` open Services at the video details.

Project cards open case studies inside the same page. Share a project using `index.html#project/project-slug`. The local project editor opens at `index.html?studio=1`.

The previous standalone HTML pages have been removed. Update any external bookmarks to the page links above.

## Source files

- `index.html`: all main website content, with readable indentation and section comments.
- `css/fonts.css`: local Satoshi font faces.
- `css/style.css`: readable layout, typography, responsive styles, and motion preferences.
- `js/navigation.js`: page selection, URL history, page titles, and navigation highlighting.
- `js/shared.js`: mobile menu, header behavior, current year, and reveal effects.
- `js/portfolio.js`: project loading, sorting, and category filters.
- `js/contact.js`: service selection, inquiry validation, email brief, and copy option.
- `js/studio-mode.js`: activates the embedded local editor when `?studio=1` is present.
- `js/project.js`: in-page project details, shareable project links, and dialog controls.
- `data/projects.json`: published project data.
- `assets/brand/`: studio mark and artwork.
- `assets/fonts/`: supplied font assets.
- `assets/work/`: project images and video files.

## Preview locally

Open the `rareform-creative` folder in VS Code and use Live Server on `index.html`, or run:

```sh
python -m http.server 5500
```

Visit `http://localhost:5500/`. Use an HTTP server because project loading uses `fetch`, which browsers restrict for local `file://` pages.

No package installation or build step is needed.

## Add or edit projects

1. Open `http://localhost:5500/index.html?studio=1` in Chrome or Edge.
2. Click **Choose website folder** and select the folder containing `index.html`.
3. Create or select a project.
4. Enter its title, category, description, case study details, and deliverables.
5. Choose a cover image and optional gallery images or video.
6. Use **Feature on homepage** to place the project before other work.
7. Save, then review the Work section at `index.html#work`.

Supported categories are **Brand Identity**, **Graphic Design**, and **Video Editing**. Hidden projects are excluded. Featured projects appear first within each category.

The manager saves metadata to `data/projects.json` and copies selected media to `assets/work/`. It edits the local folder; publishing still requires uploading or committing the changed JSON and media files together.

Deletion removes project metadata without deleting its media files. Keep a backup before removing unused assets. Browsers without folder access can edit the JSON manually or download a JSON backup; that backup does not contain media.

The site starts with an honest empty portfolio. Add real work and label self-initiated concepts accurately.

## Update studio details

Edit the relevant section in `index.html`:

- **Meet the makers:** Ayush's portfolio and LinkedIn links are included. Replace the video partner placeholder with the partner's name, role, approved portrait, and portfolio when available.
- **Contact:** Update the email links and the `contactEmail` value in `js/contact.js` if the studio email changes. The same footer serves every public view.
- **Brand assets:** Replace the mark or architecture artwork in `assets/brand/` when needed.
- **Typography:** All pages use the supplied local Satoshi family. Heading spacing, line height, and sizes adapt to the viewport.

## Inquiry form

The form validates required fields and prepares an email in the visitor's email application. The visitor must send that email to finish the inquiry. No submission is stored on the website.

**Copy project brief** provides an alternative. The service buttons open Contact and select the relevant service in the form. Shared links such as `index.html?service=Brand%20Identity#contact` preselect it too.

## Publish

Upload the contents of `rareform-creative/` to the website host. For GitHub Pages, the published folder must contain `index.html`.

When adding work, publish both `data/projects.json` and its referenced assets. Do not overwrite the separate personal portfolio repository.

Before launch, confirm team details, project media, project filters, page navigation, mobile layouts, and inquiry actions. Verify the deployed URL after publishing.
