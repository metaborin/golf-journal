"""Pronunciations shared by the Japanese hole guides and strategy scenes."""
import re


def narration(text):
    """Convert display copy to speech. Keep compounds such as 全体 and 打球 intact."""
    # Convert the old shorthand only. A sandy area needs its own course-specific description.
    text = re.sub(r'砂(?=ごえ|越え|から|[のをにがとへもはで、。]|$)', 'バンカー', text)
    text = re.sub(r'すな(?=ごえ|越え|から|[のをにがとへもは])', 'バンカー', text)
    text = text.replace('バンカー越え', 'バンカーごえ')
    text = text.replace('全体', 'ぜんたい').replace('身体', 'からだ')
    text = re.sub(r'(?<![一-龯])体(?![一-龯])', 'からだ', text)
    text = re.sub(r'(?<![一-龯])球(?![一-龯])', 'たま', text)
    return text
