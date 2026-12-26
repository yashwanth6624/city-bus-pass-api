const { Transform } = require('stream');
const { StringDecoder } = require('string_decoder');

// Transform 1: raw bytes in, one object per CSV line out
class LineSplitter extends Transform {
  constructor() {
    super({ readableObjectMode: true });
    this.decoder = new StringDecoder('utf8');
    this.rest = '';
    this.lineNo = 0;
  }

  _transform(chunk, encoding, callback) {
    const lines = (this.rest + this.decoder.write(chunk)).split(/\r?\n/);
    this.rest = lines.pop(); // the last piece may be an unfinished line
    for (const line of lines) {
      this.lineNo += 1;
      this.push({ lineNo: this.lineNo, line });
    }
    callback();
  }

  _flush(callback) {
    this.rest += this.decoder.end();
    if (this.rest.length) {
      this.lineNo += 1;
      this.push({ lineNo: this.lineNo, line: this.rest });
    }
    callback();
  }
}

module.exports = LineSplitter;