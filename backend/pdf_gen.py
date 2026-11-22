from fpdf import FPDF
from datetime import datetime
import os
import fitz

class MR4PDF(FPDF):
    def header(self):
        self.set_fill_color(0, 43, 73) # #002B49
        self.rect(0, 0, 210, 30, 'F')
        
        self.set_fill_color(225, 177, 44) # #E1B12C
        self.rect(0, 30, 210, 2, 'F')
        
        self.set_font('helvetica', 'B', 20)
        self.set_text_color(255, 255, 255)
        self.cell(0, 10, 'MR4 BROKER - DOCUMENTO ADUANEIRO', align='C', ln=True)
        self.set_font('helvetica', 'I', 10)
        self.cell(0, 10, f'Gerado em: {datetime.now().strftime("%d/%m/%Y %H:%M:%S")}', align='C', ln=True)
        self.ln(15)

    def footer(self):
        self.set_y(-15)
        self.set_font('helvetica', 'I', 8)
        self.set_text_color(128, 128, 128)
        self.cell(0, 10, f'Pagina {self.page_no()}/{{nb}}', align='C')

def parse_hex_color(hex_str: str, default=(0.0, 0.0, 0.0)):
    if not hex_str or not isinstance(hex_str, str):
        return default
    hex_clean = hex_str.strip().lstrip('#')
    if len(hex_clean) == 3:
        hex_clean = ''.join([c*2 for c in hex_clean])
    if len(hex_clean) != 6:
        return default
    try:
        return tuple(int(hex_clean[i:i+2], 16) / 255.0 for i in (0, 2, 4))
    except Exception:
        return default

def get_font_name(family: str, is_bold: bool = False, is_italic: bool = False, weight: str = 'normal') -> str:
    fam = (family or "helv").lower()
    wt = (weight or "normal").lower()
    
    bold = is_bold or (wt in ["bold", "bold_italic"])
    italic = is_italic or (wt in ["italic", "oblique", "bold_italic"])
    
    if "times" in fam:
        if bold and italic:
            return "tibi"
        if bold:
            return "tibo"
        if italic:
            return "tiit"
        return "times"
    elif "couri" in fam:
        if bold and italic:
            return "cobi"
        if bold:
            return "cobo"
        if italic:
            return "coit"
        return "couri"
    else:  # helvetica / default
        if bold and italic:
            return "hebi"
        if bold:
            return "hebo"
        if italic:
            return "heit"
        return "helv"

def get_align_code(align_str: str) -> int:
    a = (align_str or "left").lower()
    if a == "center":
        return 1
    elif a == "right":
        return 2
    elif a == "justify":
        return 3
    return 0  # left

def fill_pdf_template(data: dict, base_pdf_path: str, coordinates: dict, output_path: str):
    """
    Fills an existing PDF template using coordinates:
    x, y, width, height, font_family, font_size, is_bold, is_italic, alignment, vertical_alignment,
    color, border_style, background, prefix/suffix.
    Coordinates are scaled to standard A4 PDF points (595 x 842 pt).
    """
    doc = None
    try:
        if not base_pdf_path or base_pdf_path == "blank" or not os.path.exists(base_pdf_path):
            doc = fitz.open()
            page = doc.new_page(width=595, height=842) 
        else:
            doc = fitz.open(base_pdf_path)
            page = doc[0]
        
        for field, coords in (coordinates or {}).items():
            if not isinstance(coords, dict):
                continue

            val = data.get(field)
            if val is None or str(val).strip() == "":
                val = coords.get('fallback_text', '')
                if not val:
                    continue
            
            x = float(coords.get('x', 0))
            y = float(coords.get('y', 0))
            width = float(coords.get('width', 180))
            height = float(coords.get('height', 22))
            
            # Garantir tamanho minimo utilizavel
            if width <= 0:
                width = 180
            if height <= 0:
                height = 22

            font_size = float(coords.get('font_size', 10))
            font_family = coords.get('font_family', 'helv')
            
            # Suporte a Negrito e Itálico simultâneos
            is_bold = bool(coords.get('is_bold', coords.get('font_weight') in ['bold', 'bold_italic']))
            is_italic = bool(coords.get('is_italic', coords.get('font_weight') in ['italic', 'bold_italic']))
            
            alignment = coords.get('alignment', 'left')
            valign = coords.get('vertical_alignment', 'middle')
            color_hex = coords.get('color', '#002B49')
            
            # Estilo de Borda: 'none', 'full', 'bottom'
            border_style = coords.get('border_style')
            if not border_style:
                border_style = 'full' if coords.get('has_border') else 'none'
            
            border_color_hex = coords.get('border_color', '#000000')
            bg_color_hex = coords.get('background_color', '')
            prefix = coords.get('prefix', '')
            suffix = coords.get('suffix', '')

            display_text = f"{prefix}{val}{suffix}"
            rect = fitz.Rect(x, y, x + width, y + height)

            # Preenchimento de fundo se definido
            fill_tuple = None
            if bg_color_hex and bg_color_hex.lower() not in ['', 'transparent', '#ffffff']:
                fill_tuple = parse_hex_color(bg_color_hex)

            stroke_tuple = None
            if border_style in ['full', 'bottom']:
                stroke_tuple = parse_hex_color(border_color_hex, default=(0.0, 0.0, 0.0))

            # Desenhar Borda e/ou Fundo
            if border_style == 'full':
                page.draw_rect(
                    rect,
                    color=stroke_tuple,
                    fill=fill_tuple,
                    width=0.75
                )
            elif border_style == 'bottom':
                if fill_tuple:
                    page.draw_rect(rect, fill=fill_tuple, width=0)
                # Linha abaixo
                p1 = fitz.Point(x, y + height)
                p2 = fitz.Point(x + width, y + height)
                page.draw_line(p1, p2, color=stroke_tuple, width=1.0)
            elif fill_tuple:
                page.draw_rect(rect, fill=fill_tuple, width=0)

            font_name = get_font_name(font_family, is_bold=is_bold, is_italic=is_italic)
            align_code = get_align_code(alignment)
            text_color = parse_hex_color(color_hex, default=(0.0, 0.17, 0.29))

            avail_w = max(10.0, width - 4.0)
            measurer = page.new_shape()
            res_measure = measurer.insert_textbox(
                fitz.Rect(0, 0, avail_w, 2000),
                str(display_text),
                fontsize=font_size,
                fontname=font_name
            )
            text_height = max(font_size, 2000.0 - res_measure)

            if valign == 'top':
                offset_y = 2.0
            elif valign == 'bottom':
                bottom_pad = 4.0 if border_style == 'bottom' else 2.0
                extra_space = height - text_height - bottom_pad
                offset_y = max(2.0, extra_space)
            else: # middle
                extra_space = height - text_height
                offset_y = max(2.0, extra_space / 2.0)

            draw_rect = fitz.Rect(
                x + 2,
                y + offset_y,
                x + width - 2,
                y + offset_y + text_height + 4
            )
            
            res_draw = page.insert_textbox(
                draw_rect,
                str(display_text),
                fontsize=font_size,
                fontname=font_name,
                color=text_color,
                align=align_code
            )
            if res_draw < 0:
                page.insert_textbox(
                    fitz.Rect(x + 2, y + 2, x + width - 2, y + height - 2),
                    str(display_text),
                    fontsize=font_size,
                    fontname=font_name,
                    color=text_color,
                    align=align_code
                )

        doc.save(output_path)
    finally:
        if doc:
            doc.close()

def generate_aduaneiro_pdf(data: dict, output_path: str):
    pdf = MR4PDF()
    pdf.alias_nb_pages()
    pdf.add_page()
    pdf.set_auto_page_break(auto=True, margin=15)
    
    # Body
    pdf.set_text_color(0, 0, 0)
    pdf.set_font('helvetica', 'B', 14)
    pdf.cell(0, 10, 'DETALHES DA EXTRAÇÃO', ln=True)
    pdf.ln(5)
    
    field_labels = {
        "invoice_number": "Fatura Referência",
        "invoice_date": "Data de Emissão",
        "shipper": "Exportador (Shipper)",
        "consignee": "Importador (Consignee)",
        "notify_party": "Parte a Notificar",
        "incoterm": "Incoterm",
        "currency": "Moeda",
        "port_of_loading": "Porto de Embarque",
        "port_of_discharge": "Porto de Destino",
        "ncm_hs_code": "NCM / Classificação Fiscal",
        "gross_weight": "Peso Bruto (KG)",
        "net_weight": "Peso Líquido (KG)",
        "container_number": "Identificação Container",
        "seal_number": "Número do Lacre",
        "country_of_origin": "País de Origem",
        "payment_terms": "Termos de Pagamento"
    }

    pdf.set_font('helvetica', '', 11)
    for key, label in field_labels.items():
        val = data.get(key)
        if val is None or val == "":
            val = "Não Informado"
        
        pdf.set_font('helvetica', 'B', 10)
        pdf.cell(50, 8, f"{label}:", border='B')
        pdf.set_font('helvetica', '', 10)
        
        if key in ['shipper', 'consignee', 'notify_party'] and val:
            pdf.ln(8)
            pdf.multi_cell(0, 6, str(val))
        else:
            pdf.cell(0, 8, f" {val}", ln=True, border='B')
        
        pdf.ln(2)

    pdf.output(output_path)
    return output_path
