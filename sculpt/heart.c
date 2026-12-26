// Sculpts the Heart's stem, foot and roots as one signed distance field and meshes it (surface nets)
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
typedef struct{float x,y,z;}V;
static V v(float x,float y,float z){V a={x,y,z};return a;}
static V sub(V a,V b){return v(a.x-b.x,a.y-b.y,a.z-b.z);} static V add(V a,V b){return v(a.x+b.x,a.y+b.y,a.z+b.z);} static V mul(V a,float s){return v(a.x*s,a.y*s,a.z*s);}
static float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;} static float len(V a){return sqrtf(dot(a,a));} static V norm(V a){float l=len(a);return mul(a,1/(l+1e-9f));}
static V cross(V a,V b){return v(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
static float cl(float x,float a,float b){return x<a?a:x>b?b:x;} static float ss(float a,float b,float x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);}
static unsigned rs=1234567;static float rnd(){rs=rs*1664525u+1013904223u;return (rs>>8)/16777216.f;}
static float h3(int x,int y,int z){unsigned n=x*374761393u+y*668265263u+z*2147483647u;n=(n^(n>>13))*1274126177u;n^=n>>16;return (n&0xffffff)/16777215.f;}
static float noise(V p){int X=floorf(p.x),Y=floorf(p.y),Z=floorf(p.z);float a=p.x-X,b=p.y-Y,c=p.z-Z;a=a*a*(3-2*a);b=b*b*(3-2*b);c=c*c*(3-2*c);float s=0;for(int k=0;k<2;k++)for(int j=0;j<2;j++)for(int i=0;i<2;i++)s+=h3(X+i,Y+j,Z+k)*(i?a:1-a)*(j?b:1-b)*(k?c:1-c);return s*2-1;}
static float smin(float a,float b,float k){float h=fmaxf(k-fabsf(a-b),0)/k;return fminf(a,b)-h*h*h*k/6.f;}
typedef struct{V p[72];float r[72];float l[72];int n;V c;float R;int vine;float seed;}Root;
static Root R[160];static int nR=0;
static void fin(Root*q){V lo=v(9,9,9),hi=v(-9,-9,-9);q->l[0]=0;for(int i=0;i<q->n;i++){V p=q->p[i];lo.x=fminf(lo.x,p.x-q->r[i]);lo.y=fminf(lo.y,p.y-q->r[i]);lo.z=fminf(lo.z,p.z-q->r[i]);hi.x=fmaxf(hi.x,p.x+q->r[i]);hi.y=fmaxf(hi.y,p.y+q->r[i]);hi.z=fmaxf(hi.z,p.z+q->r[i]);if(i)q->l[i]=q->l[i-1]+len(sub(p,q->p[i-1]));}q->c=mul(add(lo,hi),.5f);q->R=len(sub(hi,lo))*.5f;}
static float prof(float y){static const float T[][2]={{-1,1.95},{-.3,1.62},{.25,1.34},{.8,1.10},{1.5,.93},{2.3,.83},{3.2,.72},{4.0,.655},{4.5,.67},{5.0,.72},{5.6,.76}};int n=11;if(y<=T[0][0])return T[0][1];for(int i=0;i<n-1;i++)if(y<T[i+1][0]){float t=(y-T[i][0])/(T[i+1][0]-T[i][0]);float m0=i?(T[i+1][1]-T[i-1][1])/(T[i+1][0]-T[i-1][0]):0,m1=i<n-2?(T[i+2][1]-T[i][1])/(T[i+2][0]-T[i][0]):0,d=T[i+1][0]-T[i][0];float t2=t*t,t3=t2*t;return (2*t3-3*t2+1)*T[i][1]+(t3-2*t2+t)*d*m0+(-2*t3+3*t2)*T[i+1][1]+(t3-t2)*d*m1;}return T[n-1][1];}
static V axis(float y){float w=sinf(3.14159f*cl(y/4.7f,0,1));return v(.17f*w*sinf(y*1.0f+.4f),0,.12f*w*sinf(y*.8f+1.6f));}
static float stem(V p){V c=axis(p.y);float x=p.x-c.x,z=p.z-c.z;float d=sqrtf(x*x+z*z),t=atan2f(z,x);float y=p.y;float tw=t+y*.22f;V q=v(cosf(t)*1.6f,y*.5f,sinf(t)*1.6f);
 float r=prof(y);float n1=noise(mul(q,1.3f)),n2=noise(add(mul(q,2.7f),v(5,2,9)));
 float fl=ss(3.4f,.2f,y);                         // deep flutes growing towards the foot
 float f=.5f+.5f*cosf(tw*9+n1*2.2f);f=powf(f,.65f);r*=1+(.17f*fl+.045f)*(f-.62f);
 float g=.5f+.5f*cosf(tw*23+n2*3.f+n1*2);r+=.030f*(g-.5f)*(1.1f-.3f*fl);
 float s=.5f+.5f*cosf(tw*47+n2*5.f);r+=.012f*(s-.5f);
 r+=.055f*n1+.03f*n2;
 // torn collars of scales above the foot
 float zw=ss(.75f,1.05f,y)*ss(2.75f,2.0f,y);if(zw>0){float yy=y+.10f*noise(v(cosf(t)*3.2f,3,sinf(t)*3.2f))+.05f*noise(v(cosf(t)*8,7,sinf(t)*8));float k=yy/.30f;float a=k-floorf(k);int id=floorf(k);float br=noise(v(cosf(t)*4.4f+id*7.3f,id*3.1f,sinf(t)*4.4f));float sc=powf(a,1.7f)*ss(1.0f,.90f,a);r+=zw*.125f*sc*ss(-.55f,.35f,br);}
 return (d-r)*.80f;}
typedef struct{float d;int id;float u,l;float ds;float vine;}Hit;
static float rootD(Root*q,V p,float*uo,float*lo,float bound){float dc=len(sub(p,q->c))-q->R;if(dc>bound)return dc+.05f;float best=1e9,bl=0;V bp=v(0,0,0),bt=v(1,0,0);float br=0;for(int i=0;i<q->n-1;i++){V a=q->p[i],b=q->p[i+1],e=sub(b,a);float t=cl(dot(sub(p,a),e)/(dot(e,e)+1e-9f),0,1);V c=add(a,mul(e,t));float r=q->r[i]+(q->r[i+1]-q->r[i])*t;float d=len(sub(p,c))-r;if(d<best){best=d;bl=q->l[i]+(q->l[i+1]-q->l[i])*t;bp=c;bt=norm(e);br=r;}}
 V s=norm(cross(bt,v(0,1,0)));V up=cross(s,bt);V o=sub(p,bp);float u=atan2f(dot(o,s),dot(o,up));*uo=u;*lo=bl;
 if(!q->vine&&best<.45f){float n=noise(v(bl*1.5f+q->seed*9,cosf(u)*1.2f,sinf(u)*1.2f));float tw=u+bl*.35f;float rg=.5f+.5f*cosf(tw*5+n*2.4f);best-=br*(.20f*(rg-.5f)+.22f*n);float g=.5f+.5f*cosf(tw*13+n*4);best-=fminf(br,.35f)*.075f*(g-.5f);best-=br*.16f*powf(fmaxf(0,noise(v(bl*2.3f+q->seed*31,cosf(u)*.7f,sinf(u)*.7f))),2)*2;best*=.8f;}
 return best;}
static float field(V p,Hit*h,float bound){float s=stem(p);if(p.y>5.3f)s=fmaxf(s,p.y-5.3f);float d=s;float rb=1e9;int id=-1;float u=0,l=0,vb=1e9;for(int i=0;i<nR;i++){if(R[i].vine)continue;float uu,ll;float k=R[i].vine?.06f:.34f;float q=rootD(&R[i],p,&uu,&ll,fmaxf(.5f,bound));if(q<d+k||h){if(q<d+k)d=smin(d,q,k);}if(R[i].vine){if(q<vb)vb=q;}if(q<rb){rb=q;id=i;u=uu;l=ll;}}
 if(h){h->d=d;h->id=id;h->u=u;h->l=l;h->ds=s-rb;h->vine=vb;}return d;}
static void make(){int N=13;for(int i=0;i<N;i++){float a=i/(float)N*6.2832f+(rnd()-.5f)*.26f;float L=3.0f+rnd()*3.1f;float r0=.40f+rnd()*.17f;Root*q=&R[nR++];q->n=44;q->seed=rnd();q->vine=0;float wa=rnd()*6,wb=.10f+rnd()*.17f,arch=(rnd()<.45f)?.24f+rnd()*.28f:0,ap=.45f+rnd()*.25f;float x=cosf(a)*.55f,z=sinf(a)*.55f;float dir=a;for(int k=0;k<q->n;k++){float t=k/(float)(q->n-1);float rr=sqrtf(x*x+z*z);float y=1.55f*expf(-powf(fmaxf(0,rr-.55f),1.25f)*1.35f)+.10f*(1-t)-.10f*ss(.6f,1,t)-.30f*ss(.86f,1,t)+arch*expf(-powf((t-ap)*7,2))+.05f*sinf(t*17+wa);q->p[k]=v(x,y,z);q->r[k]=r0*(powf(1-t,1.05f)*.93f+.035f)*(1+.16f*sinf(t*21+wa*3));dir=a+wb*3.2f*sinf(t*6.5f+wa)*ss(.1f,.5f,t)*1.6f;float st=L/(q->n-1);x+=cosf(dir)*st;z+=sinf(dir)*st;}fin(q);
  int B=2+(int)(rnd()*3);for(int b=0;b<B&&nR<140;b++){int k0=11+(int)(rnd()*20);float sg=(b&1)?1:-1;Root*m=&R[i*0+nR++];Root*pq=q;m->n=22;m->vine=0;m->seed=rnd();V p0=pq->p[k0];V dd=norm(sub(pq->p[k0+1],pq->p[k0]));float da=atan2f(dd.z,dd.x)+sg*(.55f+rnd()*.5f);float l2=.9f+rnd()*1.7f,rr=pq->r[k0]*(.50f+rnd()*.2f);float X=p0.x,Z=p0.z,Y=p0.y;float ww=rnd()*6;for(int k=0;k<m->n;k++){float t=k/(float)(m->n-1);m->p[k]=v(X,Y*(1-t)+(-.10f)*t+.13f*sinf(t*3.14f)*(rnd()*0+.7f)-.12f*ss(.8f,1,t),Z);m->r[k]=rr*((1-t)*.92f+.07f);float an=da+.6f*sinf(t*5+ww)*t-sg*.35f*t;X+=cosf(an)*l2/(m->n-1);Z+=sinf(an)*l2/(m->n-1);}fin(m);}}
 // luminous vines climbing the stem
 for(int i=0;i<9;i++){Root*q=&R[nR++];q->n=70;q->vine=1;q->seed=rnd();float a=i/9.f*6.2832f+rnd()*.4f,tu=(i&1?-1:1)*(.8f+rnd()*1.9f),top=1.9f+rnd()*1.7f,w=rnd()*6;for(int k=0;k<q->n;k++){float t=k/(float)(q->n-1);float y=.05f+t*top;float an=a+tu*t+.30f*sinf(t*9+w);V c=axis(y);float lo=.5f,hi=2.6f;for(int s=0;s<16;s++){float m=(lo+hi)/2;V p=v(c.x+cosf(an)*m,y,c.z+sinf(an)*m);float d=stem(p);for(int j=0;j<nR-1;j++)if(!R[j].vine){float u,l;d=smin(d,rootD(&R[j],p,&u,&l,.5f),.34f);}if(d<.012f)lo=m;else hi=m;}q->p[k]=v(c.x+cosf(an)*lo,y,c.z+sinf(an)*lo);q->r[k]=.062f*(1-.62f*t)*(1+.25f*sinf(t*60));}
  for(int s=0;s<2;s++)for(int k=1;k<q->n-1;k++)q->p[k]=mul(add(add(q->p[k-1],q->p[k+1]),mul(q->p[k],2)),.25f);fin(q);}}
int main(int c,char**a){float CS=c>1?atof(a[1]):.05f;make();float X0=-7.2f,Y0=-.42f,Z0=-7.2f;int nx=14.4f/CS,ny=5.7f/CS,nz=nx;size_t S=(size_t)nx*ny*nz;float*F=malloc(S*4);
 #define I(i,j,k) (((size_t)(k)*ny+(j))*nx+(i))
 const int B=8;for(int k=0;k<nz;k+=B)for(int j=0;j<ny;j+=B)for(int i=0;i<nx;i+=B){V m=v(X0+(i+B*.5f)*CS,Y0+(j+B*.5f)*CS,Z0+(k+B*.5f)*CS);float hd=B*CS*.87f;float d=field(m,0,1.2f);int far=fabsf(d)>hd*1.15f+.42f;for(int kk=k;kk<k+B&&kk<nz;kk++)for(int jj=j;jj<j+B&&jj<ny;jj++)for(int ii=i;ii<i+B&&ii<nx;ii++)F[I(ii,jj,kk)]=far?d:field(v(X0+ii*CS,Y0+jj*CS,Z0+kk*CS),0,.5f);}
 int*M=malloc(S*4);memset(M,255,S*4);V*P=malloc(400000*sizeof(V));int nv=0;static const int E[12][2]={{0,1},{2,3},{4,5},{6,7},{0,2},{1,3},{4,6},{5,7},{0,4},{1,5},{2,6},{3,7}};
 for(int k=0;k<nz-1;k++)for(int j=0;j<ny-1;j++)for(int i=0;i<nx-1;i++){float f[8];int m=0;for(int q=0;q<8;q++){f[q]=F[I(i+(q&1),j+((q>>1)&1),k+(q>>2))];if(f[q]<0)m|=1<<q;}if(m==0||m==255)continue;float x=0,y=0,z=0;int n=0;for(int e=0;e<12;e++){int p=E[e][0],q=E[e][1];if((f[p]<0)==(f[q]<0))continue;float t=f[p]/(f[p]-f[q]);x+=(p&1)+t*((q&1)-(p&1));y+=((p>>1)&1)+t*(((q>>1)&1)-((p>>1)&1));z+=(p>>2)+t*((q>>2)-(p>>2));n++;}M[I(i,j,k)]=nv;P[nv++]=v(X0+(i+x/n)*CS,Y0+(j+y/n)*CS,Z0+(k+z/n)*CS);}
 int*T=malloc(3000000*4);int nt=0;for(int k=1;k<nz-1;k++)for(int j=1;j<ny-1;j++)for(int i=1;i<nx-1;i++){float f=F[I(i,j,k)];for(int ax=0;ax<3;ax++){float g=F[I(i+(ax==0),j+(ax==1),k+(ax==2))];if((f<0)==(g<0))continue;int A,Bq,C,D;if(ax==0){A=M[I(i,j-1,k-1)];Bq=M[I(i,j,k-1)];C=M[I(i,j,k)];D=M[I(i,j-1,k)];}else if(ax==1){A=M[I(i-1,j,k-1)];Bq=M[I(i-1,j,k)];C=M[I(i,j,k)];D=M[I(i,j,k-1)];}else{A=M[I(i-1,j-1,k)];Bq=M[I(i,j-1,k)];C=M[I(i,j,k)];D=M[I(i-1,j,k)];}if(A<0||Bq<0||C<0||D<0)continue;if(f>=0){int t=Bq;Bq=D;D=t;}T[nt++]=A;T[nt++]=Bq;T[nt++]=C;T[nt++]=A;T[nt++]=C;T[nt++]=D;}}
 // attributes
 FILE*o=fopen(a[2],"wb");int hd[2]={nv,nt};fwrite(hd,4,2,o);short*ps=malloc(nv*6);signed char*ns=malloc(nv*3);unsigned char*ao=malloc(nv),*th=malloc(nv),*bl=malloc(nv),*vi=malloc(nv);signed char*rc=malloc(nv*2);short*rl=malloc(nv*2);
 V dirs[40];for(int i=0;i<40;i++){float y=1-2*(i+.5f)/40,t=i*2.39996f,r=sqrtf(1-y*y);dirs[i]=v(cosf(t)*r,y,sinf(t)*r);}
 for(int i=0;i<nv;i++){V p=P[i];float e=CS*.6f;V n=norm(v(field(v(p.x+e,p.y,p.z),0,.5f)-field(v(p.x-e,p.y,p.z),0,.5f),field(v(p.x,p.y+e,p.z),0,.5f)-field(v(p.x,p.y-e,p.z),0,.5f),field(v(p.x,p.y,p.z+e),0,.5f)-field(v(p.x,p.y,p.z-e),0,.5f)));
  float occ=0,w=0;for(int q=0;q<40;q++){float dn=dot(dirs[q],n);if(dn<.12f)continue;float m=1;float t=.05f;for(int s=0;s<7;s++){V x=add(p,add(mul(dirs[q],t),mul(n,.012f)));float d=field(x,0,.5f);if(x.y<-.02f)d=fminf(d,x.y+.02f+.05f);m=fminf(m,cl(.12f+d*5.f/(t*3+.25f),0,1));if(m<=.02f)break;t+=fmaxf(.05f,d*.9f);if(t>1.8f)break;}occ+=m*dn;w+=dn;}
  Hit h;field(p,&h,.5f);float in=-field(add(p,mul(n,-.16f)),0,.5f);
  ps[i*3]=lrintf(p.x*4000);ps[i*3+1]=lrintf(p.y*4000);ps[i*3+2]=lrintf(p.z*4000);ns[i*3]=lrintf(n.x*127);ns[i*3+1]=lrintf(n.y*127);ns[i*3+2]=lrintf(n.z*127);ao[i]=cl(occ/w,0,1)*255;th[i]=cl(in/.16f,0,1)*255;bl[i]=ss(-.16f,.16f,h.ds)*255;vi[i]=ss(.055f,.012f,h.vine)*255;rc[i*2]=lrintf(cosf(h.u)*127);rc[i*2+1]=lrintf(sinf(h.u)*127);rl[i]=lrintf(h.l*4000);}
 fwrite(ps,6,nv,o);fwrite(ns,3,nv,o);fwrite(ao,1,nv,o);fwrite(th,1,nv,o);fwrite(bl,1,nv,o);fwrite(vi,1,nv,o);fwrite(rc,2,nv,o);fwrite(rl,2,nv,o);fwrite(T,4,nt,o);{int c=0;for(int i=0;i<nR;i++)if(R[i].vine)c++;fwrite(&c,4,1,o);for(int i=0;i<nR;i++)if(R[i].vine)for(int k=0;k<70;k++){short s[3]={lrintf(R[i].p[k].x*4000),lrintf(R[i].p[k].y*4000),lrintf(R[i].p[k].z*4000)};fwrite(s,2,3,o);}}fclose(o);printf("verts %d tris %d roots %d\n",nv,nt/3,nR);}
