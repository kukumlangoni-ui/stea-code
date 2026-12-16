const guides = {
  'clean-sign-up-form': {
    steps: [
      'Open the copied HTML file in a browser to preview the form. It is plain HTML and CSS; a React setup is not required.',
      'Give each input a persistent label and connect submission to your own signup service. The example does not create an account or validate passwords on a server.',
      'Test the full keyboard path, including a failed submission. Keep the error beside the field and tell users what to correct.',
    ],
    related: [
      ['/products/file-upload-dropzone', 'File Upload Dropzone'],
      ['/products/liquid-glow-button', 'Liquid Glow Button'],
    ],
  },
  'liquid-glow-button': {
    steps: [
      'Open the copied HTML to try the glowing button. Change “YOUR BRAND” to a label that describes the action the button performs.',
      'Connect the native button to a real action, or use a link instead if it navigates to another page. Add a visible keyboard focus style; the hover effect is not a focus indicator.',
      'The example has a reduced-motion rule. Keep it when extracting the styles, and give touch users a readable static treatment that does not depend on hover.',
    ],
    related: [
      ['/tools/gradient-generator', 'CSS Gradient Generator for button colors'],
      ['/tools/box-shadow-generator', 'Box Shadow Generator for the glow'],
    ],
  },
  'file-upload-dropzone': {
    steps: [
      'Open the copied HTML and use the native file chooser to test the selection UI. The template does not upload files or provide a drop handler.',
      'Preserve keyboard access to the file input when styling the drop area. Show which file was selected and let users remove it before submission.',
      'Add your own upload handler and validate permitted file types and sizes on the server as well as in the browser.',
    ],
    related: [
      ['/products/clean-sign-up-form', 'Clean Sign Up Form'],
      ['/tools/json-formatter', 'JSON Formatter for sample upload responses'],
    ],
  },
};

export function getSteaCodeProductGuide(slug) {
  return typeof slug === 'string' && Object.hasOwn(guides, slug) ? guides[slug] : null;
}
