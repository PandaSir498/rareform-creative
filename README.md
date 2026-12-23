# RareForm Creative

A creative studio website with a single HTML file for Home, Work, Services, Studio, and Contact.

## Main website

Each public page has its own URL, content, title, and active navigation state:

| Page | Link | Content |
| --- | --- | --- |
| Home | `index.html` | Featured projects, services, studio introduction and project invitation |
| Work | `index.html#work` | Published projects and category filters |
| Services | `index.html#services` | Design, identity, graphics, and video |
| Studio | `index.html#studio` | Studio approach, makers, principles, and process |
| Contact | `index.html#contact` | Project inquiry form and contact details |

Navigation uses URL fragments. Back, Forward, refresh, and opening links in new tabs work normally. Nested links such as `index.html#video` open the corresponding details.

Project cards open case studies on Work. Share a project using `index.html#project/project-slug`. Service inquiry links use `index.html?service=Brand%20Identity#contact` to preselect the service. The local project editor opens at `index.html?studio=1`.

## Files

- `index.html` contains all five views, the shared header and footer, the project dialog and the local editor template.
- `css/style.css` contains font definitions, layouts, theme palettes and editor styles.
- `js/script.js` handles navigation, theme, gallery, project details, contact form and local editor.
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

## Light and dark appearance

The header's sun/moon button switches the entire public site between light and dark palettes. First visits follow the device preference; an explicit choice is saved under `rareform-theme` in local storage and shared between tabs. Without browser storage, the toggle still works for the current visit. Project artwork keeps its original colours. `js/script.js` applies the initial theme before styles load; `css/style.css` defines the palettes. The separate local project editor keeps its existing appearance.

## Add or edit projects

1. Open `http://localhost:5500/index.html?studio=1` in Chrome or Edge.
2. Click **Choose website folder** and select the folder containing `index.html`.
3. Create or select a project.
4. Enter its title, category, description, case study details, and deliverables.
5. Choose a cover image and optional gallery images or video.
6. Use **Feature in selected work** to place the project before other work. The first featured project uses a wider presentation on desktop.
7. Save, then review the Work page at `index.html#work`.

Supported categories are **Brand Identity**, **Graphic Design**, and **Video Editing**. Hidden projects are excluded. Featured projects appear first within each category.

The manager saves metadata to `data/projects.json` and copies selected media to `assets/work/`. It edits the local folder; publishing still requires uploading or committing the changed JSON and media files together.

Deletion removes project metadata without deleting its media files. Keep a backup before removing unused assets. Browsers without folder access can edit the JSON manually or download a JSON backup; that backup does not contain media.

Work includes Bold Lobo, Everlast, and POD from Panda Sir's personal portfolio, with clear authorship and links to the original case studies. Add real work and label self-initiated concepts accurately.

## Update studio details

Edit the relevant page:

- **Selected work:** `index.html#work` uses `data/projects.json` for the gallery, category filters, and in-page case studies. The bold previews use the optional `previewStyle` (`wide`, `tilted`, or `offset`) and `previewText` fields. Optimized artwork and source notes live in `assets/work/panda-sir/`.
- **Meet the makers:** `index.html#studio` includes Ayush's portfolio and LinkedIn links. Update the video partner's details there.
- **Contact:** Update the email links and the `contactEmail` value in `js/script.js` if the studio email changes.
- **Brand assets:** Replace the mark or architecture artwork in `assets/brand/` when needed.
- **Typography:** All pages use the supplied local Satoshi family. Heading spacing, line height, and sizes adapt to the viewport.

## Inquiry form

The form validates required fields and prepares an email in the visitor's email application. The visitor must send that email to finish the inquiry. No submission is stored on the website.

**Copy project brief** provides an alternative. The service buttons open Contact and select the relevant service in the form. Shared links such as `index.html?service=Brand%20Identity#contact` preselect it too.

## Publish

Upload the contents of `rareform-creative/` to the website host. For GitHub Pages, the published folder must contain `index.html`.

When adding work, publish both `data/projects.json` and its referenced assets. Do not overwrite the separate personal portfolio repository.

Before launch, confirm team details, project media, project filters, page navigation, mobile layouts, and inquiry actions. Verify the deployed URL after publishing.
