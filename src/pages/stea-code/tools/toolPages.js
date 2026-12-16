export const toolPages = {
  "/tools": {
    heading: "Free Developer Tools",
    title: "Free CSS Generators and JSON Formatter | STEACODE",
    description: "Build gradients, tune box shadows, and format or validate JSON in your browser. Open any tool without an account and copy the result into your project.",
    guide: "Choose a tool for your project",
    steps: [
      "For a background, choose the gradient generator. For depth around a card or button, use the shadow generator.",
      "Copy each CSS declaration into the same selector to combine a gradient with a shadow.",
      "For API data, use the JSON formatter to check syntax before editing or minifying a response."
    ]
  },
  "/tools/gradient-generator": {
    heading: "Gradient Generator",
    title: "CSS Gradient Generator for Linear and Radial Fills | STEACODE",
    description: "Choose two colors, preview a linear or radial gradient, and copy the CSS background declaration. Try presets for buttons, cards and hero sections.",
    guide: "How to make a two-color gradient",
    example: {
      heading: "Example: a purple-to-blue hero background",
      note: "Choose Diagonal (135°), then set Color 1 to #4f46e5 and Color 2 to #2563eb. Paste this declaration into your hero’s CSS rule:",
      code: "background: linear-gradient(135deg, #4f46e5, #2563eb);"
    },
    steps: [
      "Start with a preset or enter two six-digit hex colors, such as #4f46e5 and #06b6d4.",
      "Choose a direction for a linear blend. Select Radial to spread the first color from the center outward.",
      "Copy the background declaration into your CSS rule. Check text contrast at both ends of the gradient."
    ]
  },
  "/tools/box-shadow-generator": {
    heading: "Box Shadow Generator",
    title: "CSS Box Shadow Generator with Live Preview | STEACODE",
    description: "Adjust offsets, blur, spread, color and opacity to preview a CSS box shadow. Switch to inset for an inner edge and copy the finished declaration.",
    guide: "How to adjust a box shadow",
    example: {
      heading: "Example: a soft shadow for a card",
      note: "Set X to 0px, Y to 8px, blur to 24px, and spread to -4px. Use black (#000000) at 15% opacity and leave Inset off:",
      code: "box-shadow: 0px 8px 24px -4px rgba(0, 0, 0, 0.15);"
    },
    steps: [
      "Start with horizontal offset 0 and vertical offset 8px to place the shadow below the card.",
      "Increase blur to soften the edge. Use negative spread to pull the shadow inward without moving the card.",
      "Reduce opacity on light backgrounds, or select inset for a recessed effect. Copy the box-shadow declaration into your rule."
    ]
  },
  "/tools/json-formatter": {
    heading: "JSON Formatter & Validator",
    title: "JSON Formatter, Validator and Minifier | STEACODE",
    description: "Paste JSON to check syntax, indent nested objects and arrays, or remove extra whitespace. Copy the formatted or minified result without signing in.",
    guide: "How to check and format JSON",
    example: {
      heading: "Example: fix a trailing comma before minifying",
      note: "If validation fails on the input below, delete the comma before the closing brace. Then choose Minify and Copy JSON to save the compact, valid result.",
      code: '{"name":"STEA","active":true,}',
      result: '{"name":"STEA","active":true}'
    },
    steps: [
      "Clear the example and paste a JSON object or array. Remove credentials and private data first.",
      "Validate the syntax. Use double quotes for property names and remove trailing commas before trying again.",
      "Format for reading or minify for compact output. Keep long numeric IDs in quotes to avoid JavaScript rounding."
    ]
  }
};
export function toolSchema(path) {
  const page = toolPages[path];
  const url = "https://steacode.com" + path;
  const common = { "@context":"https://schema.org", name:page.heading, description:page.description, url };
  return path === "/tools"
    ? { ...common, "@type":"CollectionPage", hasPart:Object.keys(toolPages).slice(1).map(p => ({
        "@type":"WebApplication", name:toolPages[p].heading, url:"https://steacode.com"+p
      })) }
    : { ...common, "@type":"WebApplication", applicationCategory:"DeveloperApplication",
        operatingSystem:"Web", isAccessibleForFree:true, offers:{"@type":"Offer",price:"0",priceCurrency:"USD"} };
}
