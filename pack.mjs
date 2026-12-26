import fs from 'fs';import * as R from 'resedit';import {execSync} from 'child_process';
execSync('go build -trimpath -ldflags "-H windowsgui -s -w" -o ../dist/raw.exe .',{cwd:'shell',env:{...process.env,GOOS:'windows',GOARCH:'amd64',CGO_ENABLED:'0'},stdio:'inherit'});
const exe=R.NtExecutable.from(fs.readFileSync('dist/raw.exe'));const res=R.NtExecutableResource.from(exe);const ico=R.Data.IconFile.from(fs.readFileSync('icon.ico'));
R.Resource.IconGroupEntry.replaceIconsForResource(res.entries,1,1033,ico.icons.map(i=>i.data));
const v=R.Resource.VersionInfo.createEmpty();v.setFileVersion(1,0,0,0,1033);v.setProductVersion(1,0,0,0,1033);v.setStringValues({lang:1033,codepage:1200},{ProductName:'Mycel',FileDescription:'Mycel',OriginalFilename:'Mycel.exe'});v.outputToResourceEntries(res.entries);
res.outputResource(exe);fs.writeFileSync('dist/Mycel.exe',Buffer.from(exe.generate()));fs.unlinkSync('dist/raw.exe');console.log('Mycel.exe',(fs.statSync('dist/Mycel.exe').size/1e6).toFixed(1)+' MB');
