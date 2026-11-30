'use strict';

/**
 * @typedef {Object} TagResult
 * @property {string} tag       Нормализованный тег (без '#')
 * @property {string} original  Тег как в исходном тексте
 * @property {number} position  Индекс первого символа тега (после '#')
 */
const TAG_RE = /(?<![\p{L}\p{N}_])#([\p{L}\p{N}_]+)/gu;
const DIGITS_ONLY_RE = /^\p{Nd}+$/u;

function blankCode(text) {
  return text.replace(/```[\s\S]*?```|`[^`\n]*`/g, (m) => m.replace(/[^\n]/g, ' ')); // Не позволяет превращать части кода и т.д. в теги
}

class TagParser {
  constructor({ minLength = 1, maxLength = 50, lowerCase = true } = {}) {
    this.minLength = minLength;
    this.maxLength = maxLength;
    this.lowerCase = lowerCase;
  }

  /**
   * @param {string} text
   * @param {boolean} [unique=false]
   * @returns {TagResult[]}
   */
  parse(text, unique = false) {
    const tags = [];
    const seen = new Set();

    for (const match of text.matchAll(TAG_RE)) {
      const original = match[1];
      if(DIGITS_ONLY_RE.test(original)){
        continue;
      }
      if (original.length < this.minLength || original.length > this.maxLength){
        continue;
      }
      const tag = this.lowerCase ? original.toLowerCase() : original;
      if (unique && seen.has(tag)){
        continue;
      }
      seen.add(tag);

      tags.push({
        tag: tag,
        original: original,
        position: match.index + 1
      });
    }
    return tags;
  }

  ParseMarkdown(markdown) {
   if (typeof markdown !== "string"){
      throw new TypeError("Markdown must be a string");
    }
    const text = blankCode(markdown);

    return this.parse(text, true).map(item => item.tag);
  }
}

module.exports = { TagParser };
