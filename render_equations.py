import os
import matplotlib.pyplot as plt
from PIL import Image
import numpy as np

os.makedirs('eq_images', exist_ok=True)

eqs = {
    'eq_2_1': r'\Delta W_t = W_t - W_{t-1} = I_t + P_{\mathrm{eff}, t} - ET_{c, t} - S_{p, t} - O_t',
    'eq_2_2': r'ET_0 = \frac{0.408 \Delta (R_n - G) + \gamma \frac{900}{T + 273} u_2 (e_s - e_a)}{\Delta + \gamma (1 + 0.34 u_2)}',
    'eq_2_3': r'ET_c = K_c \times ET_0',
    'eq_2_4': r'D_{\mathrm{echo}} = \frac{v(T) \times t_{\mathrm{echo}}}{2}',
    'eq_2_5': r'v(T) = 331.3 \times \sqrt{1 + \frac{T}{273.15}} \approx 331.3 + 0.606 \times T',
    'eq_2_6': r'L_{\mathrm{water}} = \max\left(0.0,\; H_{\mathrm{mount}} - D_{\mathrm{echo}}\right)',
    'eq_2_7': r'S_p(t) = S_{\mathrm{base}} + c_h \cdot L_{\mathrm{water}}(t) + S_{\mathrm{crack}}(\mathrm{DAD}, \Delta t_{\mathrm{reflood}})',
    'eq_2_8': r'WL_{\mathrm{cons}} = \mathrm{Median}\left\{S_1, S_2, S_3, S_4\right\}',
    'eq_2_9': r'\left| S_i - WL_{\mathrm{cons}} \right| > 2.5\text{ cm}',
    'eq_2_10': r'WP = \frac{Y}{10 \times (I_{\mathrm{total}} + P_{\mathrm{eff}})}',
    'eq_2_11': r'P_{\mathrm{pump}} = \frac{\mathrm{HP} \times 0.746}{\eta} = \frac{2.0 \times 0.746}{0.78} = 1.913\text{ kW}',
    'eq_2_12': r'E_{\mathrm{pump}} = P_{\mathrm{pump}} \times t_{\mathrm{hours}}',
    'eq_3_1': r'\text{Accuracy (\%)} = 100 - \left( \frac{|D_{\mathrm{sensor}} - D_{\mathrm{scale}}|}{D_{\mathrm{scale}}} \right) \times 100'
}

for name, expr in eqs.items():
    # Render with Mathtext
    fig = plt.figure(figsize=(10, 1.2))
    fig.patch.set_alpha(0.0)
    
    # Place text
    ax = fig.add_axes([0, 0, 1, 1])
    ax.axis('off')
    ax.patch.set_alpha(0.0)
    
    t = ax.text(0.5, 0.5, f"${expr}$", fontsize=16, ha='center', va='center', color='#0f172a', fontfamily='serif')
    
    out_path = f'eq_images/{name}.png'
    fig.savefig(out_path, dpi=300, bbox_inches='tight', pad_inches=0.04, transparent=True)
    plt.close(fig)
    
    # Auto-crop any excess alpha margin with PIL
    im = Image.open(out_path)
    alpha = np.array(im)[:, :, 3]
    non_zero = np.where(alpha > 0)
    if len(non_zero[0]) > 0:
        y_min, y_max = non_zero[0].min(), non_zero[0].max()
        x_min, x_max = non_zero[1].min(), non_zero[1].max()
        # Add 6px padding
        p = 6
        x_min = max(0, x_min - p)
        y_min = max(0, y_min - p)
        x_max = min(im.width, x_max + p)
        y_max = min(im.height, y_max + p)
        im_crop = im.crop((x_min, y_min, x_max, y_max))
        im_crop.save(out_path)
        print(f'{name}: cropped size = {im_crop.size} (aspect ratio = {im_crop.width / im_crop.height:.2f})')
    else:
        print(f'{name}: WARNING - empty image!')

print('All 13 equations rendered and cropped successfully!')
