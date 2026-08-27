# Mathematical Model & Biomechanical Calibration Engine

This document provides a mathematical breakdown of the recommendation and post-processing algorithms used in the Hayleys Mattress Recommender system. The system combines real-time Computer Vision (MediaPipe) posture analysis with ergonomic mattress selection logic.

---

## Part 1: Computer Vision & Biomechanical Metrics Extraction

The system maps 33 normalized MediaPipe landmarks to a 2D canvas of size $W \times H$.
Let the normalized landmarks be represented as $L_i = (x_i, y_i)$ for $i \in [0, 32]$.
The pixel coordinates are computed as:
$$P_i = \left( \text{clamp}(10, W-10, x_i \cdot W), \; \text{clamp}(10, H-10, y_i \cdot H) \right)$$

Key points used:
- Nose ($P_0$)
- Left Shoulder ($P_{11}$), Right Shoulder ($P_{12}$)
- Left Hip ($P_{23}$), Right Hip ($P_{24}$)
- Left Knee ($P_{25}$), Right Knee ($P_{26}$)

### 1.1 Acromial & Pelvic Width Metrics
The biacromial (shoulder) width $W_{\text{shoulder}}$ and pelvic (hip) width $W_{\text{hip}}$ in pixels are calculated using the Euclidean distance formula:
$$W_{\text{shoulder}} = \sqrt{(P_{12, x} - P_{11, x})^2 + (P_{12, y} - P_{11, y})^2}$$
$$W_{\text{hip}} = \sqrt{(P_{24, x} - P_{23, x})^2 + (P_{24, y} - P_{23, y})^2}$$

The **Shoulder-Hip Ratio (SHR)** is:
$$SHR = \frac{W_{\text{shoulder}}}{W_{\text{hip}}}$$

### 1.2 Coronal Skeletal Tilt Angles
To determine postural tilt relative to the horizontal plane, we calculate the angle of the line connecting left and right joints.
Let $P_{\text{Left}}$ and $P_{\text{Right}}$ be the screen-left and screen-right coordinates (where $P_{\text{Left}, x} < P_{\text{Right}, x}$).

The tilt angle $\theta$ (in degrees) is given by:
$$\theta = \text{atan2}(P_{\text{Right}, y} - P_{\text{Left}, y}, \; P_{\text{Right}, x} - P_{\text{Left}, x}) \times \frac{180}{\pi}$$

- **Shoulder Tilt Angle ($\theta_{\text{shoulder}}$)**: Computed using $P_{11}$ and $P_{12}$.
- **Pelvic Tilt Angle ($\theta_{\text{pelvis}}$)**: Computed using $P_{23}$ and $P_{24}$.

### 1.3 Spine Lateral Deviation
Spine deviation quantifies lateral spinal curves (scoliosis-like drift or posture lean) relative to the vertical plumb line aligned with the pelvic center (midpoint of hips).
Let:
- Shoulder Midpoint: $M_{\text{shoulder}} = \left( \frac{P_{11, x} + P_{12, x}}{2}, \frac{P_{11, y} + P_{12, y}}{2} \right)$
- Hip Midpoint: $M_{\text{hip}} = \left( \frac{P_{23, x} + P_{24, x}}{2}, \frac{P_{23, y} + P_{24, y}}{2} \right)$
- Knee Midpoint: $M_{\text{knee}} = \left( \frac{P_{25, x} + P_{26, x}}{2}, \frac{P_{25, y} + P_{26, y}}{2} \right)$

The deviation of the nose, shoulders, and knees from the plumb line $x = M_{\text{hip}, x}$ are:
- $D_{\text{nose}} = |P_{0, x} - M_{\text{hip}, x}|$
- $D_{\text{shoulder}} = |M_{\text{shoulder}, x} - M_{\text{hip}, x}|$
- $D_{\text{knee}} = |M_{\text{knee}, x} - M_{\text{hip}, x}|$

The final spine deviation in pixels, $D_{\text{spine}}$, is capped at 45 pixels and calculated as:
$$D_{\text{spine}} = \text{min}\left( \text{max}(D_{\text{nose}}, D_{\text{shoulder}}, 0.5 \cdot D_{\text{knee}}), \; 45 \right)$$

### 1.4 Postural Symmetry Rating
The bilateral asymmetry index calculates deductions based on shoulder height differences, pelvic level imbalance, and spinal curvature:
- Shoulder level difference: $\Delta y_{\text{shoulder}} = |P_{11, y} - P_{12, y}|$
- Pelvic level difference: $\Delta y_{\text{pelvis}} = |P_{23, y} - P_{24, y}|$

The asymmetry deduction is:
$$\text{Deduction} = 1.8 \cdot \Delta y_{\text{shoulder}} + 1.5 \cdot \Delta y_{\text{pelvis}} + 0.9 \cdot D_{\text{spine}}$$

The final symmetry rating percentage is clamped between 68% and 96%:
$$\text{Symmetry Rating} (\%) = \text{clamp}(68, \; 96, \; 100 - \text{Deduction})$$

---

## Part 2: Anatomical Profile Classification

### 2.1 Morphotype (Body Type) Determination
Using the Shoulder-Hip Ratio ($SHR$):
- **Ectomorph** (slender, linear build): $SHR > 1.14$
- **Endomorph** (curvier, wider hips/pelvis): $SHR < 0.96$
- **Mesomorph** (athletic, standard build): $0.96 \le SHR \le 1.14$

### 2.2 Postural Alignment Ratings
- **Spine Alignment**:
  - *Excellent*: $D_{\text{spine}} < 12\text{px}$
  - *Fair*: $12\text{px} \le D_{\text{spine}} < 24\text{px}$
  - *Requires Support*: $D_{\text{spine}} \ge 24\text{px}$
- **Shoulder Alignment**:
  - *Aligned*: $|\theta_{\text{shoulder}}| < 1.5^\circ$
  - *Slight Tilt*: $1.5^\circ \le |\theta_{\text{shoulder}}| < 3.2^\circ$
  - *Uneven*: $|\theta_{\text{shoulder}}| \ge 3.2^\circ$

---

## Part 3: Base Firmness Index Derivation

The initial target firmness score ($F_{\text{base}}$) is calculated using a baseline firmness of 6.0 out of 10.0, adjusted according to spinal alignment needs and body morphotype.

$$F_{\text{base}} = 6.0 + \Delta F_{\text{spine}} + \Delta F_{\text{morphotype}}$$

Where:
- **$\Delta F_{\text{spine}}$ (Spine support adjustment)**:
  - $+2.0$ if Spine Alignment is "Requires Support"
  - $+1.0$ if Spine Alignment is "Fair"
  - $+0.0$ if Spine Alignment is "Excellent"
- **$\Delta F_{\text{morphotype}}$ (Body build density adjustment)**:
  - $-2.0$ if Ectomorph (requires more cushion/sink-in for pressure relief)
  - $+1.0$ if Endomorph (requires more firm pushback to prevent hip sinkage)
  - $+0.0$ if Mesomorph

The baseline score is clamped to the range $[3.0, 9.5]$.

---

## Part 4: Dynamic Recommender Calculations

When matching a mattress $M$ with the user's biomechanical profile, the system calculates a compatibility score starting from a baseline of $100$ points.

### 4.1 Step 1: User Preference Firmness Adjustment
The final target firmness $F_{\text{target}}$ incorporates the user's weight class weight-bearing correction:
$$F_{\text{target}} = \text{clamp}(3.0, \; 9.5, \; F_{\text{base}} + \Delta F_{\text{weight}})$$

Where:
- $\Delta F_{\text{weight}} = +1.5$ for *Extra Heavy (> 95kg)*
- $\Delta F_{\text{weight}} = +0.8$ for *Heavy (75-95kg)*
- $\Delta F_{\text{weight}} = -1.0$ for *Lightweight (< 55kg)*
- $\Delta F_{\text{weight}} = +0.0$ for *Standard (55-75kg)*

### 4.2 Step 2: Firmness Distance & Proximity Penalty
The difference between the mattress firmness ($F_M$) and the user's target firmness ($F_{\text{target}}$) is:
$$\Delta F_{\text{dev}} = |F_M - F_{\text{target}}|$$

The firmness penalty $P_{\text{firmness}}$ is calculated as:
$$P_{\text{firmness}} = \text{round}(\Delta F_{\text{dev}} \cdot 12)$$
If $\Delta F_{\text{dev}} > 2.0$, an additional exponential stiffness penalty is added:
$$P_{\text{firmness}} = P_{\text{firmness}} + \text{round}((\Delta F_{\text{dev}} - 2.0) \cdot 6)$$

$$\text{Score} \leftarrow \text{Score} - P_{\text{firmness}}$$

### 4.3 Step 3: Bed-Sharing Partner Kinematics
- **If User is Married/Couple (Sharing Bed)**:
  - If mattress motion isolation rating $R_{\text{motion}} \ge 5/5$: $\text{Score} \leftarrow \text{Score} + 12$ (Bonus)
  - If mattress utilizes a *Bonnell Spring Unit* (interconnected coils transmit motion): $\text{Score} \leftarrow \text{Score} - 12$ (Penalty)
- **If User is Single**:
  - $\text{Score} \leftarrow \text{Score} + 4$ (Solo Ergonomic Tuning Bonus)

### 4.4 Step 4: Stature Suspension Depth
- **If User is Tall/Very Tall (>175cm / 5'9"+)**:
  - If mattress thickness is $\ge 10\text{ inches}$ or Category is *Spring*: $\text{Score} \leftarrow \text{Score} + 5$ (Deep suspension support bonus)

### 4.5 Step 5: Sleep Position Alignment
- If user's preferred sleep position is in the mattress's ideal positions list ($Pos_{\text{pref}} \in Pos_{\text{ideal}}$): $\text{Score} \leftarrow \text{Score} + 8$ (Bonus)
- Otherwise: $\text{Score} \leftarrow \text{Score} - 10$ (Penalty)

### 4.6 Step 6: Morphotype Suitability Match
- If user's body type is in the mattress's suitability list ($T_{\text{body}} \in T_{\text{suitable}}$): $\text{Score} \leftarrow \text{Score} + 6$ (Bonus)
- Otherwise: $\text{Score} \leftarrow \text{Score} - 5$ (Penalty)

### 4.7 Step 7: Spine Orthopedic Correction & Asymmetry Compensation
- **High Deviation Correction**: If Spine Alignment is "Requires Support" or $D_{\text{spine}} > 18\text{px}$:
  - If mattress category is *Rubberized Coir* or contains *Coir* / *Euro Top*: $\text{Score} \leftarrow \text{Score} + 14$ (High-density orthopedic correction bonus)
  - Otherwise: $\text{Score} \leftarrow \text{Score} - 10$ (Inadequate structural support penalty)
- **Shoulder Asymmetry Relief**: If $|\theta_{\text{shoulder}}| > 2.5^\circ$ (and above spine correction doesn't apply):
  - If mattress has pocket springs, latex, or memory foam: $\text{Score} \leftarrow \text{Score} + 8$ (Adaptive contouring bonus)

### 4.8 Step 8: Pressure Spike Mitigation
- If user prioritizes *pressure relief* OR $SHR > 1.15$:
  - If mattress pressure relief rating $R_{\text{pressure}} \ge 4.5/5$: $\text{Score} \leftarrow \text{Score} + 8$ (Bonus)

### 4.9 Step 9: Thermal Dissipation & Airflow Ventilation
- If user prioritizes *cooling*:
  - If mattress cooling rating $R_{\text{cooling}} \ge 5/5$: $\text{Score} \leftarrow \text{Score} + 8$ (Bonus)

### 4.10 Final Compatibility Score clamping
The final compatibility score is clamped strictly between 62% and 99%:
$$\text{Compatibility Percentage} = \text{clamp}(62, \; 99, \; \text{round}(\text{Score}))$$

---

## Part 5: Multi-Objective Recommendation Ranking

Recommendations are returned using a three-pass sorting algorithm:
1. All mattresses are graded and calculated.
2. The initial sorting arranges the models by `Compatibility Percentage` descending. In case of identical scores, ties are broken by finding the model with the minimum firmness deviation $\Delta F_{\text{dev}}$ from the target:
   $$\text{Tie-Breaker Sort Criterion} = \text{argmin}(|F_M - F_{\text{target}}|)$$
3. The top 4 highest-matching models are extracted.
4. For the final user presentation, these top 4 models are sorted in **ascending order of firmness** (plush to firm) to provide a progressive trial spectrum for the customer:
   $$\text{Ascending Firmness Presentation} = \text{sort}(M_1, M_2, M_3, M_4) \text{ such that } F_{M_k} \le F_{M_{k+1}}$$
