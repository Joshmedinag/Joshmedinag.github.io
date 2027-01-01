# R2-D2 in the Canyon

Joshua Medina · Lighting, look development and compositing
Personal study · 1920 × 816 · 24 fps · 4 seconds · Silent

The head turn lasts only a few seconds. I wanted the viewer to follow the red indicator as the dome turned, with the canyon staying perfectly still. The two details I kept checking were the edge of the projector against the rock and the patch of light under the feet.

## A warm reflection at ground level

I used the neutral clay study to judge how the light described the cylinder and where the feet met the sand. In the lighting sequence, watch the lower cables as the sky joins the key. I added a warm fill to suggest light returning from the ground, then used a separate rim to catch the shoulders and dome.

The four lighting views build on one another at a fixed exposure. I isolated the specular response separately to inspect the reflection on the aluminium. The production beauty shows the complete RenderMan result before the Nuke finish.

## Wear that follows the form

I built OSL controls for the dust on the lower body, grime in the panel recesses and wear along painted edges. I left some enamel clear so the white panels still read at the scale of the full shot. On the dome, I varied roughness to let narrow reflections of the skyline break into broader highlights across the brushed areas. The wear pattern follows the head as it turns.

## Keeping the red lens small

In Nuke I used emission and the indicator matte to place a soft fringe just outside the lens. I treated the red core separately from the highlight diffusion on the metal. That let me soften the brightest reflection without losing the edge of the glass. I also eased back the saturation of the canyon and ground while keeping the blue panels distinct.

## A still background through the turn

Small changes in the dust made the whole background appear to drift. I held the canyon and dust on a fixed plate and updated the moving area at native resolution. I accounted for both the original and moving silhouettes so the rock reappeared cleanly as the projector moved away.

I used Python to compare all 96 source frames of the v060 finish against frame 001. Outside the moving silhouette and a five-pixel margin, at least 1,519,107 pixels per frame matched exactly in the PNG and EXR sequences. I also checked the turn at normal speed and quarter speed. The red channel in the lens stayed below clipping.

## Reading the light groups

For the breakdown I routed the warm fill to its own RenderMan light group in a copy of the Katana scene. In the production setup it shared a group with the sun. I added each contribution in linear space and checked each sum against the individual EXRs before applying a common viewing transform. The red practical is outside those four light groups. The full lens returns with the production beauty.

The warm fill is easiest to see near the ankles. At frame 042, switching it on lifted the average RGB code value by 4.2 levels in the feet crop and 0.1 near the dome. Adding the rim lifted the dome region by 6.8 levels. I measured these differences in the 8-bit sRGB previews. They describe how much the displayed image changed.

## My contribution

I integrated the supplied model and terrain, developed the materials and weathering, lit and rendered the shot in Katana and RenderMan, and finished it in Nuke Non-commercial. I used Python to automate render preparation, pass assembly and frame checks.

[Source credits and production tools](credits.txt)
