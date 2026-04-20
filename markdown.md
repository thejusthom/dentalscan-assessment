# Discovery Scan UX & Technical Risk Assessment

**UX Frictions & Improvements**
* **Misleading Form Validation:** The onboarding form promises a link via email and SMS regardless of whether an email is provided, and email delivery silently fails. Form logic requires strict state synchronization.
* **Missing Pre-Scan Mental Model:** Users are dropped into the scan without knowing the expected flow. Adding a brief visual flowchart clarifies user actions versus app automation, reducing drop-offs.
* **Inadequate Targeting UI:** The current circular reticle is poorly suited for human facial geometry. Replacing it with a landscape oval targeting the mouth region eliminates the frustrating "hit-and-trial" centering approach.
* **Ambiguous Instructions:** Users lack clarity on jaw positioning while the camera is active. Injecting a 3-second explicit instruction overlay *before* initiating each angle's capture improves both compliance and image quality.
* **Insufficient Result Value:** The post-scan dashboard feels sparse relative to the personal data requested, leading to a mismatched value exchange for the patient.
* **No Progress Recovery:** If the browser crashes or the user accidentally navigates away mid-scan, all captured images are lost. Session persistence would prevent repeat drop-offs, especially on mobile where accidental swipes are common.

**Technical & Stability Risks**
* **Non-Consensual Auto-Capture:** The current flow triggers captures automatically without explicit user readiness.
* **No Image Quality Validation:** The app submits whatever frame it captured with no client-side checks for brightness, sharpness, or lens obstruction. A basic quality gate before accepting each capture would prevent the AI pipeline from processing unusable images.
* **Mobile Camera Stability:** Because centering is difficult, the user is constantly adjusting their phone. If the auto-capture fires during these micro-adjustments, it risks processing highly blurred frames. The application must evaluate accelerometer/gyroscope stability and target alignment *before* triggering the shutter to ensure diagnostic-quality images.