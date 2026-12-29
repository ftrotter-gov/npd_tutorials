# NPD Tutorials community

## Project Members

| Role | Name | Affiliation |
| --- | --- | --- |
| Initial maintainer | Fred Trotter | CMS |

## Feedback

[Open a GitHub issue](https://github.com/ftrotter-gov/npd_tutorials/issues)
with the question you want the directory to answer. For a broken example,
include the tutorial link, the public query, the date you ran it and what
you expected to see. Omit patient information, credentials and private URLs.

## Contributing a query

1. Choose the [practitioner](NPD%20FHIR%20Queries/Practitioner%20Queries.md)
   or [payer](NPD%20FHIR%20Queries/Payer%20Queries.md) guide. For a new topic,
   add a Markdown file in [NPD FHIR Queries](NPD%20FHIR%20Queries/) and link
   it from the [documentation index](README.md#documentation-index).
2. Describe the question and give readers a working link and a copyable
   request. Explain which identifiers to replace and how to read the result.
3. Add the example to the corresponding section in [the interactive
   catalog](assets/examples.js). Use the same path and parameters as the
   guide and a unique ID within the topic. Keep existing IDs stable so
   links to individual examples continue to work.
4. Run the query against the public directory. Check that the result
   answers the question, inspect warnings and follow any relevant references.
   Date any sample counts so readers know when you observed them.

To preview the interactive examples, run `python3 -m http.server 8000 --bind 127.0.0.1`
in the repository root and open [the local site](http://127.0.0.1:8000/).
Check the URL, run the example and compare the overview with the JSON.
GitHub Pages serves the [tutorials](https://ftrotter-gov.github.io/npd_tutorials/) from the root of `main`.

Report security vulnerabilities through the
[CMS disclosure program](https://bugcrowd.com/cms-vdp).
