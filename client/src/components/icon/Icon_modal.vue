<script setup>
import {computed, inject, ref, watch} from "vue";
import Tag_list from "@/components/icon/tag_list.vue";
import Icon_image from "@/components/icon/Icon_image.vue";
import Icon_node_preview from "@/components/icon/Icon_node_preview.vue";
import {version_span_parts, version_list, icon_houdini_name} from "@/scripts/database.js";
import {track_goal} from "@/scripts/analytics.js";

let props = defineProps({
  position: Object,
  visibility: Boolean,
  data: Object,
});

let emits = defineEmits(['close'])

const search = inject('search')

// Like clicking a tag: shows every icon of this category
function search_category() {
  search.value = `#category ${props.data.category.toLowerCase()}`
}

const houdini_name = computed(() => icon_houdini_name(props.data))

const copied = ref(false)
const copy_count = ref(0) // Keys the popup so every click replays its animation
const popup_style = ref({})
let copied_timeout = null

function reset_copied() {
  clearTimeout(copied_timeout)
  copied.value = false
}

async function add_to_clipboard(e) {
  await navigator.clipboard.writeText(houdini_name.value);
  track_goal("copy_icon", {icon: houdini_name.value})

  // Kept far enough from the edges for the popup to stay fully on screen
  const margin = 50
  popup_style.value = {
    left: `${Math.min(Math.max(e.clientX, margin), window.innerWidth - margin)}px`,
    top: `${Math.max(e.clientY - 12, margin)}px`,
  }

  clearTimeout(copied_timeout)
  copy_count.value++
  copied.value = true
  copied_timeout = setTimeout(reset_copied, 1000)
}

// The modal is reused between icons, don't carry the state over to the next one
watch([() => props.data?.id, () => props.visibility], reset_copied)

function download_svg(data) {
  let file = data.name
  let category = data.category
  let path

  if (category.length < 1 || category === 'icons') path = `/icons/${file}.svg`
  else path = `/icons/${category}/${file}.svg`

  const a = document.createElement("a");
  a.href = path;
  a.download = file;
  a.style.display = "none";
  document.body.appendChild(a);
  a.dispatchEvent(new MouseEvent("click", {
    bubbles: false,
    cancelable: true,
    composed: false
  }));
  document.body.removeChild(a);
}

const version_parts = computed(() => version_span_parts(props.data.versions))

// Every icon added or redrawn in the release this span starts in
function search_new(release) {
  search.value = `#new ${release}`
}
const version_title = computed(() => version_list(props.data.versions))

function close(e) {
  if (props.visibility === true) emits('close')
}


// Flip based on whether the space to the right of the click point can
// actually fit the modal's worst-case width (the same cap the CSS
// max-width enforces), rather than a fixed screen-percentage split — a
// fixed split can still pick "grow rightward" for a click near the
// middle of a narrow screen even though the modal needs more room than
// is actually left, pushing it past the viewport edge.
const modal_max_width = computed(() => Math.min(400, window.innerWidth - 24))

const screen_flip = computed(() => {
  const space_right = window.innerWidth - props.position.x
  return space_right < modal_max_width.value
})

const position_style = computed(() => {
  const margin = 13

  // Clamp the offset itself so the box — whose width is always <=
  // modal_max_width thanks to the CSS max-width cap — can never be
  // pushed past the *opposite* edge either, which a raw click-relative
  // offset doesn't guard against on narrow screens where the modal's
  // worst-case width leaves little to no slack either side.
  const min_offset = margin
  const max_offset = Math.max(margin, window.innerWidth - modal_max_width.value - margin)

  if (screen_flip.value) {
    const right = Math.min(Math.max(props.position['xf'] - margin, min_offset), max_offset)
    return `
  right:${right}px;
  top:${props.position['y'] - margin}px;
  `
  }

  const left = Math.min(Math.max(props.position['x'] - margin, min_offset), max_offset)
  return `
  left:${left}px;
  top:${props.position['y'] - margin}px;
  `
})

</script>

<template>
  <div class="icon_modal_wrapper"
       v-show="props.visibility" v-if="props.data" v-click-outside="close"
       :style="position_style">

    <div class="sidebar" :style="screen_flip ? 'left:0;right:auto' : ''">

      <div class="bi-x sidebar_button" @click="close"/>
<!--      <div class="bi-download sidebar_button" @click="download_svg(data)"/>-->

    </div>

    <icon_image :style="screen_flip ? 'margin-left: auto;' : '' + 'cursor:pointer'"
                :icon_id="props.data.id" :scale_min="1" @click="close"/>

    <div class="icon_name full_name"
         :title="data['name']"> {{ data['name'].replaceAll("_", ' ') }}
    </div>

    <div class="icon_category" :title="`Show all ${data['category']} icons`"
         @click="search_category">{{ data['category'] }}</div>

    <div class="icon_path_box" @click="add_to_clipboard">
      <div class="bi-copy"/>
      <div>{{ houdini_name }}</div>
    </div>

    <div v-if="copied" :key="copy_count" class="copy_popup" :style="popup_style">
      <div class="bi-check-lg"/>
      <div>Copied</div>
    </div>

    <tag_list class="tags"
              :content="data['tags']"
              v-show="data['tags']"
              :expanded="true"
              title="Tags"/>

    <div class="node_prev_list">
      <icon_node_preview class="node_prev" :icon_id="props.data.id" :bg_color="0"/>
      <icon_node_preview class="node_prev" :icon_id="props.data.id" :bg_color="1"/>
      <icon_node_preview class="node_prev" :icon_id="props.data.id" :bg_color="2"/>
    </div>

    <div class="version_note" :title="version_title">Available in Houdini
      <template v-for="(part, i) in version_parts" :key="part.text">{{ i ? ', ' : '' }}<span
          class="version_link" :title="`Show icons new in Houdini ${part.release}`"
          @click="search_new(part.release)">{{ part.text }}</span></template>
    </div>

  </div>
</template>

<style scoped>
.icon_modal_wrapper {
  position: absolute;
  z-index: 100;
  display: flex;
  flex-flow: column wrap;
  justify-items: flex-start;
  align-items: flex-start;

  width: auto;
  max-width: min(400px, calc(100vw - 24px));

  padding: 20px;
  border: #262626 3px solid;
  border-radius: 8px;
  user-select: none;
  background: linear-gradient(to bottom, #1f1f1f 25%, #1d2626 150%);
  box-shadow: rgba(0, 0, 0, 0.9) 0 0 30px, rgba(0, 0, 0, 0.8) 0 0 50px;
}

.sidebar {
  z-index: 10;
  cursor: pointer;
  position: absolute;
  right: 0;
  top: 0;
  display: flex;
  flex-flow: column;
  justify-content: center;
  align-items: center;
  /*gap: 5px;*/
}

.sidebar_button {
  position: relative;
  margin: 5px;
  padding: 10px;
  border-radius: 5px;
  color: #404040;
  font-size: 1.2em;
  line-height: 1;
}

.sidebar_button:hover {
  background-color: #2c3e50;
  color: #e6e6e6;
}

.icon_name {
  /*outline: 1px solid orange;*/
  color: white;
  font-size: 1em;
  /*text-align: center;*/

  align-items: center;
  vertical-align: center;
  padding: 3px 0 3px 0;
  /*margin: 3px;*/
  white-space: nowrap;
  text-overflow: ellipsis;
  overflow: hidden;
}

.full_name {
  word-break: break-word;
  white-space: wrap;
  text-overflow: unset;
  overflow: unset;
}

.icon_category {
  /*outline: 1px solid orange;*/
  color: rgba(84, 84, 84, 1);
  font-size: 0.8em;
  font-weight: 1000;
  line-height: 1;
  /*text-align: center;*/

  align-items: center;
  vertical-align: center;
  white-space: nowrap;
  text-overflow: ellipsis;
  overflow: hidden;

  z-index: 5;
  cursor: pointer;
  padding: 3px 6px;
  margin-left: -6px;
  border-radius: 5px;
}

.icon_category:hover {
  background-color: #2a4766;
  color: #d9d9d9;
}

.icon_path_box {
  z-index: 5;
  cursor: pointer;

  display: flex;
  flex-flow: row;
  justify-content: center;
  align-items: center;
  gap: 5px;

  margin: 20px 0 0 0;
  padding: 15px;
  width: 100%;

  background-color: #262626;
  outline: 2px solid #666666;
  border-radius: 5px;
  color: #e6e6e6;

  font-size: 0.9em;
  line-height: 1;
}

.icon_path_box:hover {
  background-color: #2c3e50;
  outline: 2px solid #486582;
}

.copy_popup {
  position: fixed;
  z-index: 20;
  pointer-events: none;

  display: flex;
  align-items: center;
  gap: 5px;

  padding: 6px 10px;
  background-color: #2a4766;
  outline: 2px solid #5f89b3;
  border-radius: 5px;
  box-shadow: rgba(0, 0, 0, 0.6) 0 2px 10px;
  color: white;

  font-size: 0.8em;
  line-height: 1;
  white-space: nowrap;

  animation: copy_popup 800ms ease-out forwards;
}

@keyframes copy_popup {
  0% {
    opacity: 0;
    transform: translate(-50%, -80%);
  }
  10% {
    opacity: 1;
    transform: translate(-50%, -100%);
  }
  70% {
    opacity: 1;
    transform: translate(-50%, -100%);
  }
  100% {
    opacity: 0;
    transform: translate(-50%, -130%);
  }
}

.tags {
  /*width: 100%;*/
  max-width: 300px;
  z-index: 5;

  margin-top: 25px;
}

.node_prev_list {
  z-index: 5;
  display: flex;
  flex-flow: row wrap;
  gap: 5px;
  margin-top: 15px;
}

.version_note {
  margin-top: 12px;
  color: #808080;
  font-size: 0.75em;
  line-height: 1.2;
}

.version_link {
  cursor: pointer;
  padding: 1px 3px;
  border-radius: 4px;
}

.version_link:hover {
  background-color: #2a4766;
  color: #d9d9d9;
}

</style>
