# Classical Error-Correcting Codes

## Project Overview

This project reconstructs classical error-correcting codes using algebra and geometry. It explores how their design principles can be generalized to offer new perspectives and guide further code constructions.

## Use of Error-Correcting Codes?

Information can be corrupted during storage or transmission. Error-correcting codes add structured redundancy that helps us detect errors and recover the intended data.

**A single bit can change what happens.**

During a *Super Mario 64* speedrun, Mario unexpectedly warped upward. An analysis produced similar behavior by changing one bit in his stored height, although the popular cosmic-ray explanation remains unconfirmed. [Original analysis](https://www.youtube.com/watch?v=X5cwuYFUUAY).

[![Watch the original Mario upwarp incident](https://img.youtube.com/vi/bhBf5crp0i8/hqdefault.jpg)](https://www.youtube.com/watch?v=bhBf5crp0i8&t=8s)

*Click the image to watch Mario suddenly warp upward in the original recording. Footage: DOTA_TeaBag, [TTC Upwarp Highlight](https://www.youtube.com/watch?v=bhBf5crp0i8).*

A glitch may not matter much in a game. However, in other important applications, we do not want errors in the information we rely on. To prevent unexpected behavior caused by memory errors, modern computers such as servers use **ECC memory**: memory with built-in error detection and correction, capable of correcting single-bit errors. [Micron's explanation](https://www.micron.com/about/micron-glossary/ecc-memory).

**Images must survive the journey through space.**

Voyager 2 used Reed–Solomon codes to protect data transmitted during its Uranus and Neptune encounters. Without error correction, transmission errors could corrupt the images reaching Earth. [NASA/JPL technical report, §6.2.2](https://descanso.jpl.nasa.gov/DPSummary/Descanso4--Voyager.pdf).

In an experiment, NASA sent a digital *Mona Lisa* from Earth to the Lunar Reconnaissance Orbiter. The received data contained errors and missing pixels; Reed–Solomon decoding recovered the original image. [Original paper, Fig. 5](https://ntrs.nasa.gov/api/citations/20150010734/downloads/20150010734.pdf).

![Actual lunar laser communication experiment: received image before correction on the left and Reed–Solomon recovery on the right](https://upload.wikimedia.org/wikipedia/commons/e/ef/Reed%E2%80%93Solomon_error_correction_Mona_Lisa_LroLrLasercomFig4.jpg)

*Left: received image before correction. Right: image recovered using Reed–Solomon coding. Credit: Xiaoli Sun / NASA Goddard. [Image source](https://commons.wikimedia.org/wiki/File:Reed%E2%80%93Solomon_error_correction_Mona_Lisa_LroLrLasercomFig4.jpg).*

## Collected Works

1. **[Hamming Code and How to Extend the Concept of Correction to Other Fields](Hamming_Code_and_How_to_Extend_the_Concept_of_Correction_to_Other_Fields/Hamming_Code_and_How_to_Extend_the_Concept_of_Correction_to_Other_Fields.pdf)** — Kai Luo.

   [Read the paper](Hamming_Code_and_How_to_Extend_the_Concept_of_Correction_to_Other_Fields/Hamming_Code_and_How_to_Extend_the_Concept_of_Correction_to_Other_Fields.pdf) · [Brief Overview](Overview_of_Hamming_Code_and_Hamming_Ball/Overview_of_Hamming_Code_and_Hamming_Ball.pdf) · [LaTeX source](Hamming_Code_and_How_to_Extend_the_Concept_of_Correction_to_Other_Fields/Hamming_Code_and_How_to_Extend_the_Concept_of_Correction_to_Other_Fields.tex) · [Visualization](https://acgcomrade.github.io/error-correcting-codes/hamming-algebra/)
