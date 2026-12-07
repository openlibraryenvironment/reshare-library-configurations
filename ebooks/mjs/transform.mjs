/*

999 11
{
  "a": "location",
  "b": "barcode",
  "c": "callNumber",
  "d": "callNumberType",
  "g": "copy",
  "i": "institutionName",
  "j": "vendor",
  "k": "numberOfPieces",
  "l": "localId",
  "m": "price",
  "n": "enumeration",
  "o": "territory",
  "p": "policy",
  "q": "currency",
  "r": "priceType",
  "s": "sourceType",
  "u": "chronology",
  "v": "volume",
  "w": "yearCaption",
  "x": "itemMaterialType",
  "y": "itemId",
  "z": "availability"
}

999 12 (online)
{
  "u": "uri",
  "n": "termsGoverningAccess"
  "r": "rigts",
  "x": "nonPublicNote",
  "z": "publicNote"
}
*/

const localFields = {
  'US-PBL': {
    name: 'Lehigh',
    ils: 'FOLIO',
    idField: '001',
    online: {
      tag: '856',
      subs: { u: 'u', n: 'n', r: 'r', x: 'x', z: 'z' }
    },
    physical: {
      tag: '952',
      subs: { a: 'd', b: 'm', c: 'e', d: 'h', x: 'i' },
      noAdd: { a: 'Online' },
      lendLocs: ['Fairchild - 5th Floor - North', 'Fairchild - 6th Floor - North - Media Collection', 'Fairchild - 6th Floor - North', 'Fairchild - 7th Floor - North', 'LMC-B', 'LMC-G', 'Linderman 1st Floor - Reading Room - Faculty Authors', 'Linderman 1st Floor - Reading Room - Juvenile Collection', 'Linderman 1st Floor - Reading Room - New Books', 'Linderman 1st Floor - Reading Room - Reading Room Collection', 'Linderman 1st Floor - Rotunda', 'Linderman 2nd Floor - Rotunda', 'Linderman 3rd Floor - Rotunda', 'Linderman 3rd Floor - Stacks', 'Linderman 4th Floor - Stacks', 'Linderman Ground Floor - Lower Level', 'Linderman Ground Floor - Upper Level', 'Lucy\'s Cafe - Linderman Ground Level Rotunda']
    }
  },
  'US-NNU': {
    name: 'New York University',
    ils: 'Alma',
    online: {
      tag: '996',
      subs: { u: 'f', n: 'g', r: 'r', x: 'x', z: 'c' },
      urlRecipe: 'https://search.library.nyu.edu/permalink/01NYU_INST/1d6v258/alma%%',
    },
    physical: {
      tag: '995',
      subs: { a: 'n,o', b: 'b', c: 'z', d: 'y', x: 't', n: 'f,g', u: 'i,j', k: 'p', y: 'a'},
      lendLocs: [ 'BOBST BLEIS', 'BOBST EASIA', 'BOBST EASOV', 'BOBST FOLIO', 'BOBST MAIN', 'BOBST OVER', 'BOBST RR4CL', 'BOBST SCORE', 'OSNYU COUR', 'OSNYU COUR4', 'OSNYU EASIA', 'OSNYU MAIN' ]
    }
  },
  'US-NNNS': {
    name: 'New School',
    ils: 'Alma',
    online: {
      tag: '996',
      subs: { u: 's', n: 'g', x: 'x', z: 'c' }
    },
    physical: {
      tag: '995',
      subs: { a: 'n,o', b: 'b', c: 'z', d: 'y', x: 't', n: 'f,g', u: 'i,j', k: 'p', y: 'a'},
      lendLocs: ['TNSFO MAIN', 'TNSGI MAIN', 'TNSOS MAIN', 'TNSSC MAIN']
    }
  }
};

const rtypes = [ 'online', 'physical', 'vendor' ];

function getSubs(field) {
  let subs = {};
  field.subfields.forEach(s => {
    let code = Object.keys(s);
    if (!subs[code]) subs[code] = [];
    if (subs[code].indexOf(s[code]) === -1) subs[code].push(s[code]);
  });
  return subs;
}

export function showSettings() {
  return (localFields);
}

export function cluster_transform(clusterStr) {
  let now = new Date().toISOString();
  now = now.replace(/^(\d{4})-(\d\d)-(\d\d).*/, '$1$2$3000000.0')
  const f005 = now;
  let cluster = JSON.parse(clusterStr);
  let crecs = cluster.records;
  const f001 = cluster.clusterId;
  let f999s = [];
  let outItems = [];
  let preSize = '';
  let mainBib;
  let isMainBib;
  let mainIsil;
  for (let x = 0; x < crecs.length; x++) {
    let crec = crecs[x];
    let sid = crec.sourceId;
    let lid = crec.localId;
    let rec = crec.payload.marc;
    let unknown = false;
    if (rec.leader) {
      rec.leader = rec.leader.replace(/^\D{5}/, '00000');
      rec.leader = rec.leader.replace(/^(.{10})22\D{5}/, '$12200000');
    }
    let lerr = (rec.leader && !rec.leader.match(/^\d{5}[a-z]{3}[ a][ a]22\d\d\d\d\d...4500$/)) ? true : false;
    if (!rec.leader || lerr) {
      let badLeader = rec.leader;
      rec.leader = '00000nam a2200000 a 4500';
      unknown = true;
      let noteField = {
        '599': {
          ind1: ' ',
          ind2: ' ',
          subfields: [
            { a: `Encountered a bad leader "${badLeader}". Using the default leader.`}
          ]
        }
      };
      rec.fields.push(noteField);
    }
    let rsize = rec.leader.substring(0, 5);
    if (rsize > preSize) {
      isMainBib = 1;
      mainIsil = sid;
      mainBib = { leader: rec.leader, fields: [] };
    } else {
      isMainBib = 0;
    }
    preSize = rsize;

    // figure out mtypes from leader codes
    let mt = rec.leader.substring(6, 7);
    let bl = rec.leader.substring(7, 8);
    let mtype = '';
    if (unknown) {
      mtype = 'UNK'
    } else if (bl.match(/[sb]/)) {
      mtype = 'CNR';
    } else if (mt.match(/[at]/)) {
      mtype = 'BKS';
    } else if (mt === 'm') {
      mtype = 'COM';
    } else if (mt.match(/[ef]/)) {
      mtype = 'MAP';
    } else if (mt.match(/[cd]/)) {
      mtype = 'SCO';
    } else if (mt.match(/[if]/)) {
      mtype = 'REC';
    } else if (mt === 'g') {
      mtype = 'VIS';
    } else {
      mtype = 'MIX';
    }

    let recFields = {};
    let bibCall = {};

    for (let y = 0; y < rec.fields.length; y++) {
      let field = rec.fields[y];
      let tag = Object.keys(field)[0];
      if (tag.match(/050|082|09\d/)) {
        let csubs = getSubs(field[tag]);
        let a = (csubs.a) ? csubs.a.join(' ') : '';
        bibCall[tag] = (a && csubs.b) ? a + ' ' + csubs.b[0] : (a) ? a : '';
      }
      if (!recFields[tag]) recFields[tag] = [];
      recFields[tag].push(field[tag]);
      if (isMainBib) { 
        if ((tag > '009' && tag < '831') || tag.match(/^88./)) {
          mainBib.fields.push(field);
        }
        if (tag === '008' || tag === '007' || tag === '006') mainBib.fields.push(field);
      }
    }

    let lf = localFields[sid];
    let isSuppressed = false;
    let folio999;
    if (lf && lf.ils && lf.ils === 'FOLIO') {
      let ff999 = recFields['999'];
      if (ff999) {
        for (let x = 0; x < ff999.length; x++) {
          let f = ff999[x];
          if (f.ind1 === 'f' && f.ind2 === 'f') {
            let subs = getSubs(f);
            if (subs.t && subs.t[0] === '1') {
              isSuppressed = true
            }
            delete subs.s;
            folio999 = subs;
          }
        }
      }
    }
    let controlNumber = lid;

    controlNumber = controlNumber.replace(/^oai.+:/, '');
    
    if (lf && lf.idField) {
      let tag = lf.idField.substring(0, 3);
      let sf = lf.idField.substring(3);
      let field = recFields[tag];
      if (lf.idField.match(/^00/)) {
        controlNumber = (recFields[lf.idField]) ? recFields[lf.idField][0] : '';
      } else if (field && sf) {
        let subs = getSubs(field[0]);
        controlNumber = (subs[sf]) ? subs[sf][0] : '';
      }
    }

    if (folio999) {
      let subs = [ { i: folio999.i[0], t: folio999.t[0], l: controlNumber, s: sid } ];
      mainBib.fields.push({ '999': { ind1: 'f', ind2: 'f', subfields: subs } });
    }
    let f999 = {
      ind1: '1',
      ind2: '0',
      subfields: [
        { i: cluster.clusterId },
        { l: controlNumber },
        { s: sid }
      ]
    };
    for (let a = 0; a < cluster.matchValues.length; a++) {
      f999.subfields.push({ m: cluster.matchValues[a] });
    }
    if (!isSuppressed) f999s.push({ '999': f999 });

    // normalized item fields
    if (lf) {
      for (let z = 0; z < rtypes.length; z++) {
        let rtype = rtypes[z];
        let lfr = lf[rtype];
        if (!lfr) break;
        let lfTag = (lfr)? lfr.tag : ''
        let items = recFields[lfTag] || [];
        let linkedFields = {};
        let dl = lfr.delimiter || ' ';
        if (lfr.linkedField) {
          let extra = recFields[lfr.linkedField] || [];
          for (let e = 0; e < extra.length; e++) {
            let exField = extra[e];
            let esubs = getSubs(exField);
            let link = esubs[lfr.linkSubs[1]];
            linkedFields[link] = exField;
          }
        }
        controlNumber = controlNumber.trim();
        
        for (let i = 0; i < items.length; i++) {
          let item = items[i];
          let ind2 = (rtype === 'online') ? '2' : (rtype === 'vendor') ? '3' : '1';
          let outItem = {
            '999' : {
              ind1: "1",
              ind2: ind2,
              subfields: [
                { l: controlNumber },
                { s: 'ISIL:' + sid },
                { i: lf.name },
                { t: mtype }
              ]
            }
          }
          let subData = getSubs(item);
          let location = '';
          let itype = '';
          let hasUrl = false;
          let ndata = '';
          let addField = true;
          for (let c in lfr.subs) {
            if (lfr.linkSubs && lfr.linkSubs[0] && lfr.subs[c].match(/^\w{3}/)) {
              let lsf = lfr.subs[c].substring(3);
              let linkDat = subData[lfr.linkSubs[0]];
              if (linkDat) {
                let linkedItem = linkedFields[linkDat];
                let linkedSubs = (linkedItem) ? getSubs(linkedItem) : {};
                let linkedData = linkedSubs[lsf] || [];
                if (linkedData[0]) {
                  let linkedSubField = {};
                  if (c === 'a') location = linkedData[0];
                  if (c === 'x') itype = linkedData[0];
                  linkedSubField[c] = linkedData[0];
                  outItem['999'].subfields.push(linkedSubField);
                }
              }
            }
            let codes = lfr.subs[c].split(/,/);
            let fdata = [];
            for (let x = 0; x < codes.length; x++) {
              let code = codes[x];
              if (subData[code]) {
                let res = subData[code].join(dl);
                fdata.push(res);
              }
            }
            let text = fdata.join(dl);
            text = text.trim();
            if (c === 'c' && lfr.subs.c.match(/^%/)) {
              let cnTags = lfr.subs.c.split(/\|/);
              for (let t = 0; t < cnTags.length; t++) {
                let tag = cnTags[t].replace(/^%/, '');
                text = bibCall[tag];
                if (text) break;
              }
            }
            if (text) {
              let obj = {};
              if (c === 'u' && lfr.urlRecipe) {
                text = lfr.urlRecipe.replace(/%%/, controlNumber);
              }
              obj[c] = text;
              if (rtype === 'online') {
                if (c === 'u' && text) hasUrl = true;
                if (c === 'n') ndata = text;
              }
              outItem['999'].subfields.push(obj);
            }
            if (!location && c === 'a') {
              location = text;
            }
            if (!itype && c === 'x') {
              itype = text;
            }
            if (lfr.noAdd && lfr.noAdd[c]) {
              let re = new RegExp(lfr.noAdd[c], 'i');
              if (text.match(re)) addField = false;
            }
          }
          
          if (addField) {
            if (rtype === 'online') {
              let policy = (ndata.match(/EILLWholeBookPermitted/)) ? 'LOANABLE' : 'UNLOANABLE';
              outItem['999'].subfields.push({ p: policy });
            } else if (rtype === 'physical') {
              let policy = '';
              if (lf.lendLocs && lf.lendItypes) {
                policy = (lfr.lendLocs.indexOf(location) > -1 && lfrlendItypes.indexOf(itype) > -1) ? 'LOANABLE' : 'UNLOANABLE'; 
              } else if (lf.rlendLocs && lfr.notLendItypes) {
                policy = (lfr.lendLocs.indexOf(location) > -1 && lfr.notLendItypes.indexOf(itype) === -1) ? 'LOANABLE' : 'UNLOANABLE';
              } else if (lfr.lendLocs) {
                policy = (lfr.lendLocs.indexOf(location) > -1) ? 'LOANABLE' : 'UNLOANABLE';
              } else {
                policy = 'UNLOANABLE';
              }
              if (lfr.lendFunc) {
                policy = lf.lendFunc(recFields, outItem['999']) || policy;
              }
              outItem['999'].subfields.push({ p: policy });
            }
            if ((rtype === 'online' && hasUrl) || rtype !== 'online') {
              if (!isSuppressed) outItems.push(outItem);
            }
          }
        }
      }
    }
  }

  mainBib.fields.unshift({ '005': f005 });
  if (mainIsil) mainBib.fields.unshift({ '003': mainIsil });
  mainBib.fields.unshift({ '001': f001 });
  mainBib.fields.push(...f999s);
  mainBib.fields.push(...outItems);
  return JSON.stringify(mainBib, null, 2);
}

