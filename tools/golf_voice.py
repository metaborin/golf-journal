"""Pronunciations shared by the Japanese hole guides and strategy scenes."""
import re


# Some readings that are valid in general Japanese change the meaning of a
# golf instruction. These are speech-only, and are applied to all 11 scenes.
_GOLF_READINGS = (
    ('振り幅', 'フリハバ'), ('ふりはば', 'フリハバ'),
    ('強振', 'きょうしん'), ('振り切れる', 'ふりきれる'),
    ('止め所', 'とめどころ'), ('落とし所', 'おとしどころ'),
    ('止め', 'とめ'), ('止ま', 'とま'),
    ('見える', 'みえる'), ('保てる', 'たもてる'),
    ('下り', 'くだり'), ('傾いて', 'かたむいて'),
    ('前が開ける', '前がひらける'), ('距離に入りません', '距離にはいりません'),
    ('奥行き', 'おくゆき'), ('おく行き', 'おくゆき'),
    ('風向き', 'かざむき'), ('右は谷です', '右はタニです'),
    ('右奥を空け、', 'みぎおくには残さず、'),
    ('間の広いところ', 'あいだの広いところ'),
    ('バンカーを越し、', 'バンカーをこえて、'),
)


def narration(text):
    """Convert display copy to speech. Keep compounds such as 全体 and 打球 intact."""
    # Haruka clips the final long vowel of パーフォー before a pause.
    text = re.sub(r'^(\d+)(?:番|ばん)、パー、?(スリー|フォー|ファイブ|シックス)[、。]',
                  r'\1ばん、パー\2です。', text)
    # Prevent emergency-number readings only in a distance or distance range.
    text = re.sub(r'(?<!\d)110(?=ヤード|メートル|から\d+ヤード)', 'ひゃくじゅう', text)
    for original, reading in _GOLF_READINGS:
        text = text.replace(original, reading)
    text = re.sub(r'(?<![一-龯])(?<!追い)(?<!向かい)風(?=[のがとをではにも、。])', 'かぜ', text)
    # Convert the old shorthand only. A sandy area needs its own course-specific description.
    text = re.sub(r'砂(?=ごえ|越え|から|[のをにがとへもはで、。]|$)', 'バンカー', text)
    text = re.sub(r'すな(?=ごえ|越え|から|[のをにがとへもは])', 'バンカー', text)
    text = text.replace('バンカー越え', 'バンカーごえ')
    text = text.replace('全体', 'ぜんたい').replace('身体', 'からだ')
    text = re.sub(r'(?<![一-龯])体(?![一-龯])', 'からだ', text)
    text = re.sub(r'(?<![一-龯])球(?![一-龯])', 'たま', text)
    return text
