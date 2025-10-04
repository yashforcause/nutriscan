<script setup>
import { ref } from "vue";
const file = ref(null); const result = ref(null); const loading = ref(false);
function onSelect(e){file.value=e.target.files[0];}
async function upload(){
 if(!file.value) return alert('Select an image');
 loading.value=true;
 const f=new FormData(); f.append('image',file.value);
 const r=await fetch('/api/scan',{method:'POST',body:f});
 result.value=await r.json(); loading.value=false;
}
</script>
<template>
  <div style='padding:2rem'>
    <h2>Scan Food</h2>
    <input type='file' accept='image/*' @change='onSelect' />
    <button @click='upload' :disabled='loading'>Analyze</button>
    <div v-if='result'>
      <h3>Total Calories: {{ result.totalCalories }}</h3>
      <ul><li v-for='(i,k) in result.items' :key='k'>{{i.name}} — {{i.calories}} kcal</li></ul>
    </div>
  </div>
</template>